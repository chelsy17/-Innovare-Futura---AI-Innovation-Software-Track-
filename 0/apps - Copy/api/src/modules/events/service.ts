import { Prisma, type MemberRole } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import type { z } from 'zod';
import type { Attendee, BadgeArt, CheckinResult, CheckinStation, Event, EventWhen, UserMini } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { HttpError, badRequest, conflict, forbidden, notFound } from '../../lib/http.js';
import { QR_SLOT_SECONDS } from '../../lib/constants.js';
import {
  asAccent,
  asBadgeArt,
  badgeSelect,
  campusMiniSelect,
  checkinWindow,
  spaceMiniSelect,
  toBadge,
  toCampusMini,
  toSpaceMini,
  toUserBadge,
  toUserMini,
  eventStatus,
  userBadgeInclude,
  userMiniSelect,
} from '../../lib/dto.js';
import { RelationshipLoader, type Viewer } from '../../lib/viewer.js';
import { emitCheckinCount } from '../../sockets/emit.js';
import { awardBadge, checkAchievements } from '../badges/service.js';
import { loadSpace, membershipsFor, viewableSpaceWhere } from '../spaces/access.js';
import { newCheckinCode, newCheckinSecret, qrToken, slotEndsAt, slotOf, verifyCode, verifyQrToken } from './checkin.js';
import type { checkinBody, createBody, listQuery, updateBody } from './schemas.js';

export const eventInclude = {
  campus: { select: campusMiniSelect },
  space: { select: { ...spaceMiniSelect, visibility: true } },
  badge: { select: badgeSelect },
  _count: { select: { checkins: true } },
} satisfies Prisma.EventInclude;

type EventRow = Prisma.EventGetPayload<{ include: typeof eventInclude }>;

const PAGE_EVENT_ROLES: MemberRole[] = ['OWNER', 'ADMIN', 'EDITOR'];
const GROUP_EVENT_ROLES: MemberRole[] = ['OWNER', 'ADMIN', 'MODERATOR'];

// ─── Serialization ──────────────────────────────────────────────────────

export async function serializeEvents(rows: EventRow[], viewer: Viewer, now = new Date()): Promise<Event[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const rel = new RelationshipLoader(viewer.id);
  await rel.load();

  const [rsvpGroups, myRsvps, myCheckins, memberships, friendRsvps] = await Promise.all([
    prisma.eventRsvp.groupBy({ by: ['eventId', 'status'], where: { eventId: { in: ids } }, _count: { _all: true } }),
    prisma.eventRsvp.findMany({ where: { userId: viewer.id, eventId: { in: ids } }, select: { eventId: true, status: true } }),
    prisma.eventCheckin.findMany({ where: { userId: viewer.id, eventId: { in: ids } }, select: { eventId: true } }),
    membershipsFor(viewer.id, [...new Set(rows.map((r) => r.spaceId))]),
    rel.connected.size
      ? prisma.eventRsvp.findMany({
          where: { eventId: { in: ids }, status: 'GOING', userId: { in: [...rel.connected] } },
          select: { eventId: true, user: { select: userMiniSelect } },
          take: 200,
        })
      : Promise.resolve([]),
  ]);

  const going = new Map<string, number>();
  const interested = new Map<string, number>();
  for (const g of rsvpGroups) (g.status === 'GOING' ? going : interested).set(g.eventId, g._count._all);
  const mine = new Map(myRsvps.map((r) => [r.eventId, r.status]));
  const checked = new Set(myCheckins.map((c) => c.eventId));
  const friends = new Map<string, UserMini[]>();
  for (const f of friendRsvps) {
    const list = friends.get(f.eventId) ?? [];
    if (list.length < 5) list.push(toUserMini(f.user));
    friends.set(f.eventId, list);
  }

  return rows.map((r) => {
    const m = memberships.get(r.spaceId);
    const roles = r.space.type === 'PAGE' ? PAGE_EVENT_ROLES : GROUP_EVENT_ROLES;
    const canManage =
      viewer.role === 'ADMIN' || r.createdById === viewer.id || (!!m && m.status === 'ACTIVE' && roles.includes(m.role));
    const win = checkinWindow(r, now);
    const goingCount = going.get(r.id) ?? 0;
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt.toISOString(),
      campus: toCampusMini(r.campus),
      location: r.location,
      onlineUrl: r.onlineUrl,
      capacity: r.capacity,
      tags: r.tags,
      checkinMethod: r.checkinMethod,
      status: eventStatus(r, now),
      space: toSpaceMini(r.space),
      badge: toBadge(r.badge),
      counts: { going: goingCount, interested: interested.get(r.id) ?? 0, checkins: r._count.checkins },
      isFull: r.capacity != null && goingCount >= r.capacity,
      myRsvp: mine.get(r.id) ?? null,
      checkedIn: checked.has(r.id),
      checkinWindow: { opensAt: win.opensAt.toISOString(), closesAt: win.closesAt.toISOString(), isOpen: win.isOpen },
      canManage,
      connectionsGoing: friends.get(r.id) ?? [],
    } satisfies Event;
  });
}

async function loadVisibleEvent(id: string, viewer: Viewer) {
  const row = await prisma.event.findFirst({
    where: { id, space: viewableSpaceWhere(viewer) },
    include: { ...eventInclude, space: { select: { ...eventInclude.space.select, members: { where: { userId: viewer.id, status: 'ACTIVE' }, select: { role: true } } } } },
  });
  if (!row) throw notFound('Event');
  const role = row.space.members[0]?.role;
  const roles = row.space.type === 'PAGE' ? PAGE_EVENT_ROLES : GROUP_EVENT_ROLES;
  const canManage = viewer.role === 'ADMIN' || row.createdById === viewer.id || (!!role && roles.includes(role));
  return { row, canManage };
}

// ─── Queries ────────────────────────────────────────────────────────────

function endOfToday(now: Date) {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d;
}

/**
 *  now      live right now
 *  today    not ended, starts before midnight (includes live)
 *  week     not ended, starts within 7 days (includes today)
 *  upcoming not ended (default)
 *  past     ended, newest first; paginate with `before`
 */
export async function list(viewer: Viewer, q: z.infer<typeof listQuery>): Promise<Event[]> {
  const now = new Date();
  const when: EventWhen = q.when;
  const timeWhere: Record<EventWhen, Prisma.EventWhereInput> = {
    now: { startsAt: { lte: now }, endsAt: { gte: now } },
    today: { endsAt: { gte: now }, startsAt: { lte: endOfToday(now) } },
    week: { endsAt: { gte: now }, startsAt: { lte: new Date(now.getTime() + 7 * 86400000) } },
    upcoming: { endsAt: { gte: now } },
    past: { endsAt: { lt: now }, ...(q.before ? { startsAt: { lt: new Date(q.before) } } : {}) },
  };
  const rows = await prisma.event.findMany({
    where: {
      AND: [
        { cancelledAt: null },
        { space: viewableSpaceWhere(viewer) },
        timeWhere[when],
        q.campus ? { campus: { code: q.campus } } : {},
        q.tag ? { tags: { has: q.tag } } : {},
        q.space ? { space: { slug: q.space } } : {},
      ],
    },
    include: eventInclude,
    orderBy: { startsAt: when === 'past' ? 'desc' : 'asc' },
    take: q.limit,
  });
  return serializeEvents(rows, viewer, now);
}

export async function get(id: string, viewer: Viewer): Promise<Event> {
  const { row } = await loadVisibleEvent(id, viewer);
  const [event] = await serializeEvents([row], viewer);
  return event!;
}

// ─── Create / update / cancel ───────────────────────────────────────────

function glyphFrom(title: string) {
  const letters = title
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-z0-9]/g, ''))
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase());
  return (letters.slice(0, 2).join('') || 'EV').slice(0, 3);
}

async function campusIdFor(code: string | null | undefined) {
  if (code === undefined) return undefined;
  if (!code) return null;
  const campus = await prisma.campus.findUnique({ where: { code }, select: { id: true } });
  if (!campus) throw badRequest('VALIDATION_ERROR', `Unknown campus code "${code}".`);
  return campus.id;
}

export async function create(slug: string, viewer: Viewer, input: z.infer<typeof createBody>): Promise<Event> {
  const { row: space, perms } = await loadSpace(slug, viewer);
  if (!perms.canCreateEvents) {
    throw forbidden(space.forumMode ? 'Forums cannot host events.' : 'Only organizers of this space can create events.');
  }
  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);
  if (endsAt.getTime() - startsAt.getTime() > 14 * 86400000) throw badRequest('VALIDATION_ERROR', 'Events can last at most 14 days.');

  const art: BadgeArt = asBadgeArt(
    {
      shape: 'stamp',
      color: asAccent(space.accent),
      glyph: glyphFrom(input.title),
      label: input.title.slice(0, 24),
      ...input.badgeArt,
    },
    input.title,
  );
  const campusId = input.campusCode === undefined ? space.campusId : await campusIdFor(input.campusCode);

  const event = await prisma.event.create({
    data: {
      space: { connect: { id: space.id } },
      createdBy: { connect: { id: viewer.id } },
      title: input.title,
      description: input.description ?? '',
      startsAt,
      endsAt,
      ...(campusId ? { campus: { connect: { id: campusId } } } : {}),
      location: input.location ?? null,
      onlineUrl: input.onlineUrl ?? null,
      capacity: input.capacity ?? null,
      tags: input.tags ?? [],
      checkinMethod: input.checkinMethod ?? 'QR',
      checkinSecret: newCheckinSecret(),
      checkinCode: newCheckinCode(),
      badge: {
        create: {
          slug: `event-${randomBytes(5).toString('hex')}`,
          name: input.title,
          description: `Checked in at ${input.title}.`,
          type: 'EVENT',
          art: art as unknown as Prisma.InputJsonValue,
        },
      },
    },
  });
  return get(event.id, viewer);
}

export async function update(id: string, viewer: Viewer, input: z.infer<typeof updateBody>): Promise<Event> {
  const { row, canManage } = await loadVisibleEvent(id, viewer);
  if (!canManage) throw forbidden('Only organizers can edit this event.');
  const startsAt = input.startsAt ? new Date(input.startsAt) : row.startsAt;
  const endsAt = input.endsAt ? new Date(input.endsAt) : row.endsAt;
  if (endsAt <= startsAt) throw badRequest('VALIDATION_ERROR', 'The event must end after it starts.');
  const campusId = await campusIdFor(input.campusCode);
  await prisma.event.update({
    where: { id },
    data: {
      title: input.title,
      description: input.description,
      startsAt,
      endsAt,
      campusId,
      location: input.location,
      onlineUrl: input.onlineUrl,
      capacity: input.capacity,
      tags: input.tags,
      checkinMethod: input.checkinMethod,
    },
  });
  if (input.title) {
    await prisma.badge.update({
      where: { id: row.badgeId },
      data: { name: input.title, description: `Checked in at ${input.title}.` },
    });
  }
  return get(id, viewer);
}

export async function cancel(id: string, viewer: Viewer): Promise<Event> {
  const { canManage } = await loadVisibleEvent(id, viewer);
  if (!canManage) throw forbidden('Only organizers can cancel this event.');
  await prisma.event.update({ where: { id }, data: { cancelledAt: new Date() } });
  return get(id, viewer);
}

// ─── RSVP ───────────────────────────────────────────────────────────────

export async function rsvp(id: string, viewer: Viewer, status: 'GOING' | 'INTERESTED' | null): Promise<Event> {
  const { row } = await loadVisibleEvent(id, viewer);
  if (row.cancelledAt) throw badRequest('VALIDATION_ERROR', 'This event was cancelled.');
  if (row.endsAt < new Date()) throw badRequest('VALIDATION_ERROR', 'This event has already ended.');

  if (status === null) {
    await prisma.eventRsvp.deleteMany({ where: { eventId: id, userId: viewer.id } });
    return get(id, viewer);
  }
  if (status === 'GOING' && row.capacity != null) {
    const going = await prisma.eventRsvp.count({ where: { eventId: id, status: 'GOING', NOT: { userId: viewer.id } } });
    if (going >= row.capacity) throw conflict('EVENT_FULL', 'This event is full. You can still mark yourself as interested.');
  }
  await prisma.eventRsvp.upsert({
    where: { eventId_userId: { eventId: id, userId: viewer.id } },
    create: { eventId: id, userId: viewer.id, status },
    update: { status },
  });
  return get(id, viewer);
}

// ─── Check-in ───────────────────────────────────────────────────────────

/** Organizer view: rotating QR token or 6-digit code, window and live count. */
export async function station(id: string, viewer: Viewer): Promise<CheckinStation> {
  const { row, canManage } = await loadVisibleEvent(id, viewer);
  if (!canManage) throw forbidden('Only organizers can open check-in.');
  const win = checkinWindow(row);
  const slot = slotOf();
  const token = qrToken(row.checkinSecret, row.id, slot);
  return {
    eventId: row.id,
    method: row.checkinMethod,
    isOpen: win.isOpen,
    opensAt: win.opensAt.toISOString(),
    closesAt: win.closesAt.toISOString(),
    count: row._count.checkins,
    code: row.checkinMethod === 'CODE' ? row.checkinCode : null,
    qr:
      row.checkinMethod === 'QR'
        ? {
            token,
            path: `/checkin/${row.id}?t=${encodeURIComponent(token)}`,
            expiresAt: slotEndsAt(slot).toISOString(),
            rotateSeconds: QR_SLOT_SECONDS,
          }
        : null,
  };
}

export async function checkin(id: string, viewer: Viewer, input: z.infer<typeof checkinBody>): Promise<CheckinResult> {
  const { row } = await loadVisibleEvent(id, viewer);
  const win = checkinWindow(row);
  if (!win.isOpen) {
    throw badRequest('CHECKIN_CLOSED', 'Check-in opens 15 minutes before the event and closes 15 minutes after it ends.');
  }
  if (input.method !== row.checkinMethod) {
    throw badRequest('WRONG_METHOD', `This event uses ${row.checkinMethod === 'BUTTON' ? 'button' : row.checkinMethod} check-in.`);
  }
  if (input.method === 'QR' && !(input.token && verifyQrToken(row.checkinSecret, row.id, input.token))) {
    throw badRequest('CHECKIN_INVALID', 'That QR code has expired. Scan the screen again.');
  }
  if (input.method === 'CODE' && !(input.code && verifyCode(row.checkinCode, input.code))) {
    throw badRequest('CHECKIN_INVALID', 'That code is not right. Check with the organizer.');
  }

  const already = await prisma.eventCheckin.findUnique({ where: { eventId_userId: { eventId: id, userId: viewer.id } }, select: { id: true } });
  if (already) throw new HttpError(409, 'ALREADY_CHECKED_IN', 'You are already checked in.');

  let created;
  try {
    created = await prisma.eventCheckin.create({ data: { eventId: id, userId: viewer.id, method: input.method } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new HttpError(409, 'ALREADY_CHECKED_IN', 'You are already checked in.');
    }
    throw err;
  }

  const earned = await awardBadge(viewer.id, row.badgeId, row.id);
  const badge =
    earned ??
    toUserBadge(
      await prisma.userBadge.findUniqueOrThrow({
        where: { userId_badgeId: { userId: viewer.id, badgeId: row.badgeId } },
        include: userBadgeInclude,
      }),
    );
  const newBadges = await checkAchievements(viewer.id, 'checkin');
  const count = await prisma.eventCheckin.count({ where: { eventId: id } });
  emitCheckinCount(id, count);

  return { checkedInAt: created.checkedInAt.toISOString(), method: created.method, badge, newBadges, count };
}

export async function attendees(id: string, viewer: Viewer): Promise<Attendee[]> {
  const { canManage } = await loadVisibleEvent(id, viewer);
  if (!canManage) throw forbidden('Only organizers can see the attendee list.');
  const rows = await prisma.eventCheckin.findMany({
    where: { eventId: id },
    include: { user: { select: userMiniSelect } },
    orderBy: { checkedInAt: 'desc' },
  });
  return rows.map((r) => ({ user: toUserMini(r.user), method: r.method, checkedInAt: r.checkedInAt.toISOString() }));
}

// ─── Calendar export ────────────────────────────────────────────────────

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

export async function ics(id: string, viewer: Viewer): Promise<{ filename: string; body: string }> {
  const { row } = await loadVisibleEvent(id, viewer);
  const location = [row.location, row.campus?.name].filter(Boolean).join(', ');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Planet CUNY//Events//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${row.id}@planetcuny.local`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(row.startsAt)}`,
    `DTEND:${icsDate(row.endsAt)}`,
    `SUMMARY:${icsText(row.title)}`,
    `DESCRIPTION:${icsText(`${row.description}\n\nHosted by ${row.space.name} on Planet CUNY.`)}`,
    ...(location ? [`LOCATION:${icsText(location)}`] : []),
    ...(row.onlineUrl ? [`URL:${row.onlineUrl}`] : []),
    ...(row.cancelledAt ? ['STATUS:CANCELLED'] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const filename = `${row.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'event'}.ics`;
  return { filename, body: lines.join('\r\n') + '\r\n' };
}
