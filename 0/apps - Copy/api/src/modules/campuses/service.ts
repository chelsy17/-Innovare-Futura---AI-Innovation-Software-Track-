import type { Campus, CampusDetail } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { notFound } from '../../lib/http.js';
import { campusMiniSelect, toCampusMini } from '../../lib/dto.js';
import type { Viewer } from '../../lib/viewer.js';
import { list as listEvents } from '../events/service.js';
import { postInclude, serializePosts } from '../posts/serialize.js';
import { serializeSpaces, spaceFullSelect, viewableSpaceWhere } from '../spaces/access.js';

async function counts() {
  const now = new Date();
  const [students, spaces, events] = await Promise.all([
    prisma.user.groupBy({ by: ['campusId'], where: { emailVerified: true }, _count: { _all: true } }),
    prisma.space.groupBy({ by: ['campusId'], _count: { _all: true } }),
    prisma.event.groupBy({ by: ['campusId'], where: { cancelledAt: null, endsAt: { gte: now } }, _count: { _all: true } }),
  ]);
  const toMap = (rows: { campusId: string | null; _count: { _all: number } }[]) =>
    new Map(rows.filter((r) => r.campusId).map((r) => [r.campusId!, r._count._all]));
  return { students: toMap(students), spaces: toMap(spaces), events: toMap(events) };
}

/** All 25 campuses, ordered by name, with simple counts. */
export async function list(): Promise<Campus[]> {
  const [rows, c] = await Promise.all([
    prisma.campus.findMany({ select: { id: true, ...campusMiniSelect }, orderBy: { name: 'asc' } }),
    counts(),
  ]);
  return rows.map((r) => ({
    ...toCampusMini(r)!,
    counts: {
      students: c.students.get(r.id) ?? 0,
      spaces: c.spaces.get(r.id) ?? 0,
      upcomingEvents: c.events.get(r.id) ?? 0,
    },
  }));
}

export async function detail(code: string, viewer: Viewer): Promise<CampusDetail> {
  const row = await prisma.campus.findUnique({ where: { code }, select: { id: true, ...campusMiniSelect } });
  if (!row) throw notFound('Campus');
  const c = await counts();

  const since = new Date(Date.now() - 14 * 86400000);
  const [spaceRows, upcomingEvents, threadRows] = await Promise.all([
    prisma.space.findMany({
      where: { campusId: row.id },
      select: spaceFullSelect,
      orderBy: [{ verified: 'desc' }, { members: { _count: 'desc' } }],
      take: 50,
    }),
    listEvents(viewer, { when: 'upcoming', campus: code, limit: 12 }),
    prisma.post.findMany({
      where: { deletedAt: null, createdAt: { gte: since }, space: { campusId: row.id, ...viewableSpaceWhere(viewer) } },
      include: postInclude,
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);
  const threads = await serializePosts(threadRows, viewer);
  const rank = (p: (typeof threads)[number]) => p.counts.score + p.counts.likes + 2 * p.counts.comments;
  threads.sort((a, b) => rank(b) - rank(a));

  return {
    campus: {
      ...toCampusMini(row)!,
      counts: {
        students: c.students.get(row.id) ?? 0,
        spaces: c.spaces.get(row.id) ?? 0,
        upcomingEvents: c.events.get(row.id) ?? 0,
      },
    },
    spaces: await serializeSpaces(spaceRows, viewer),
    upcomingEvents,
    topThreads: threads.slice(0, 5),
  };
}
