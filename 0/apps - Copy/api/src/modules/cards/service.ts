import type { Prisma } from '@prisma/client';
import type { z } from 'zod';
import type { DeckCard, Page, StudentCard } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { badRequest, notFound } from '../../lib/http.js';
import { eventMiniSelect, pageOf, toEventMini } from '../../lib/dto.js';
import { RelationshipLoader, adultWhere, visibleProfileWhere, type Viewer } from '../../lib/viewer.js';
import { buildCard, cardUserSelect } from '../users/card.js';
import type { discoverQuery } from './schemas.js';

/**
 * Meet Students: verified adults whose full profile the viewer can see.
 * Minors are never listed here (or in people search).
 */
export async function discover(viewer: Viewer, q: z.infer<typeof discoverQuery>): Promise<Page<StudentCard>> {
  const rel = new RelationshipLoader(viewer.id);
  await rel.load();
  const where: Prisma.UserWhereInput = {
    AND: [
      { emailVerified: true, id: { not: viewer.id } },
      adultWhere(),
      visibleProfileWhere(viewer, rel.connected),
      q.campus ? { campus: { code: q.campus } } : {},
      q.major ? { major: { contains: q.major, mode: 'insensitive' } } : {},
      q.interest ? { interests: { has: q.interest } } : {},
      q.before ? { createdAt: { lt: new Date(q.before) } } : {},
    ],
  };
  const rows = await prisma.user.findMany({
    where,
    select: cardUserSelect,
    orderBy: { createdAt: 'desc' },
    take: q.limit + 1,
  });
  return pageOf(rows, q.limit, (r) => Promise.all(r.map((u) => buildCard(u, viewer, rel))), (r) => r.createdAt);
}

export async function deck(viewer: Viewer): Promise<DeckCard[]> {
  const rel = new RelationshipLoader(viewer.id);
  const rows = await prisma.cardSave.findMany({
    where: { userId: viewer.id },
    select: { savedAt: true, savedUser: { select: cardUserSelect }, metAt: { select: eventMiniSelect } },
    orderBy: { savedAt: 'desc' },
  });
  return Promise.all(
    rows.map(async (r) => ({
      card: await buildCard(r.savedUser, viewer, rel),
      savedAt: r.savedAt.toISOString(),
      metAt: r.metAt ? toEventMini(r.metAt) : null,
    })),
  );
}

export async function save(viewer: Viewer, username: string, metAtEventId?: string): Promise<DeckCard> {
  const target = await prisma.user.findUnique({ where: { username }, select: { id: true, emailVerified: true } });
  if (!target?.emailVerified) throw notFound('Student');
  if (target.id === viewer.id) throw badRequest('VALIDATION_ERROR', 'You cannot save your own card.');
  if (metAtEventId) {
    const exists = await prisma.event.findUnique({ where: { id: metAtEventId }, select: { id: true } });
    if (!exists) throw badRequest('VALIDATION_ERROR', 'Unknown event.');
  }
  const row = await prisma.cardSave.upsert({
    where: { userId_savedUserId: { userId: viewer.id, savedUserId: target.id } },
    create: { userId: viewer.id, savedUserId: target.id, metAtEventId: metAtEventId ?? null },
    update: metAtEventId ? { metAtEventId } : {},
    select: { savedAt: true, savedUser: { select: cardUserSelect }, metAt: { select: eventMiniSelect } },
  });
  return {
    card: await buildCard(row.savedUser, viewer, new RelationshipLoader(viewer.id)),
    savedAt: row.savedAt.toISOString(),
    metAt: row.metAt ? toEventMini(row.metAt) : null,
  };
}

export async function unsave(viewer: Viewer, username: string) {
  const target = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  if (!target) throw notFound('Student');
  await prisma.cardSave.deleteMany({ where: { userId: viewer.id, savedUserId: target.id } });
  return { ok: true };
}
