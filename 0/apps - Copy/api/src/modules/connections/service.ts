import type { Prisma } from '@prisma/client';
import type { ConnectionItem, ConnectionsOverview } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { badRequest, conflict, forbidden, notFound } from '../../lib/http.js';
import { toUserMini, userMiniSelect } from '../../lib/dto.js';
import type { Viewer } from '../../lib/viewer.js';
import { notify } from '../notifications/service.js';

const include = {
  requester: { select: userMiniSelect },
  addressee: { select: userMiniSelect },
} satisfies Prisma.ConnectionInclude;

type Row = Prisma.ConnectionGetPayload<{ include: typeof include }>;

function toItem(c: Row, viewerId: string): ConnectionItem {
  const outgoing = c.requesterId === viewerId;
  return {
    id: c.id,
    user: toUserMini(outgoing ? c.addressee : c.requester),
    status: c.status,
    direction: c.status === 'ACCEPTED' ? 'MUTUAL' : outgoing ? 'OUTGOING' : 'INCOMING',
    createdAt: c.createdAt.toISOString(),
  };
}

export async function overview(viewer: Viewer): Promise<ConnectionsOverview> {
  const rows = await prisma.connection.findMany({
    where: { OR: [{ requesterId: viewer.id }, { addresseeId: viewer.id }] },
    include,
    orderBy: { createdAt: 'desc' },
  });
  const items = rows.map((r) => toItem(r, viewer.id));
  return {
    connections: items.filter((i) => i.direction === 'MUTUAL'),
    incoming: items.filter((i) => i.direction === 'INCOMING'),
    outgoing: items.filter((i) => i.direction === 'OUTGOING'),
  };
}

/** Send a request. If they already asked you, this accepts theirs instead. */
export async function request(viewer: Viewer, username: string): Promise<ConnectionItem> {
  const target = await prisma.user.findUnique({ where: { username }, select: { id: true, emailVerified: true } });
  if (!target?.emailVerified) throw notFound('Student');
  if (target.id === viewer.id) throw badRequest('VALIDATION_ERROR', 'You cannot connect with yourself.');

  const existing = await prisma.connection.findFirst({
    where: {
      OR: [
        { requesterId: viewer.id, addresseeId: target.id },
        { requesterId: target.id, addresseeId: viewer.id },
      ],
    },
    include,
  });
  if (existing) {
    if (existing.status === 'ACCEPTED') return toItem(existing, viewer.id);
    if (existing.requesterId === viewer.id) return toItem(existing, viewer.id);
    return respond(viewer, existing.id, 'accept');
  }

  const created = await prisma.connection.create({ data: { requesterId: viewer.id, addresseeId: target.id }, include });
  const actor = toUserMini(created.requester);
  await notify(target.id, 'CONNECTION_REQUEST', {
    message: `${actor.displayName} wants to connect`,
    link: '/connections',
    actor,
  });
  return toItem(created, viewer.id);
}

/** Addressee accepts or declines. Declining deletes the request. */
export async function respond(viewer: Viewer, id: string, action: 'accept' | 'decline'): Promise<ConnectionItem> {
  const conn = await prisma.connection.findUnique({ where: { id }, include });
  if (!conn) throw notFound('Connection request');
  if (conn.addresseeId !== viewer.id) throw forbidden('Only the person who received the request can respond.');
  if (conn.status === 'ACCEPTED') throw conflict('CONFLICT', 'You are already connected.');

  if (action === 'decline') {
    await prisma.connection.delete({ where: { id } });
    return toItem(conn, viewer.id);
  }
  const saved = await prisma.connection.update({
    where: { id },
    data: { status: 'ACCEPTED', respondedAt: new Date() },
    include,
  });
  const actor = toUserMini(saved.addressee);
  await notify(saved.requesterId, 'CONNECTION_ACCEPTED', {
    message: `${actor.displayName} accepted your connection request`,
    link: `/u/${actor.username}`,
    actor,
  });
  return toItem(saved, viewer.id);
}

/** Either side removes a connection or cancels a pending request. */
export async function remove(viewer: Viewer, id: string) {
  const conn = await prisma.connection.findUnique({ where: { id } });
  if (!conn) throw notFound('Connection');
  if (conn.requesterId !== viewer.id && conn.addresseeId !== viewer.id) throw forbidden();
  await prisma.connection.delete({ where: { id } });
  return { ok: true };
}
