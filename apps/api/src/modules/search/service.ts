import type { SearchResults, SearchType } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { toUserMini, userMiniSelect } from '../../lib/dto.js';
import { RelationshipLoader, adultWhere, visibleProfileWhere, type Viewer } from '../../lib/viewer.js';
import { eventInclude, serializeEvents } from '../events/service.js';
import { postInclude, serializePosts } from '../posts/serialize.js';
import { serializeSpaces, spaceFullSelect, viewableSpaceWhere } from '../spaces/access.js';

/**
 * Simple case-insensitive search (ILIKE). Minors never appear in people results.
 */
export async function search(viewer: Viewer, q: string, type: SearchType): Promise<SearchResults> {
  const take = type === 'all' ? 8 : 25;
  const want = (t: SearchType) => type === 'all' || type === t;
  const rel = new RelationshipLoader(viewer.id);
  await rel.load();
  const contains = { contains: q, mode: 'insensitive' as const };
  const tag = q.toLowerCase();

  const [people, spaces, events, posts] = await Promise.all([
    want('people')
      ? prisma.user.findMany({
          where: {
            AND: [
              { emailVerified: true },
              adultWhere(),
              visibleProfileWhere(viewer, rel.connected),
              { OR: [{ displayName: contains }, { username: contains }, { major: contains }, { interests: { has: tag } }] },
            ],
          },
          select: userMiniSelect,
          take,
        })
      : [],
    want('spaces')
      ? prisma.space.findMany({
          where: { OR: [{ name: contains }, { description: contains }, { courseCode: contains }, { category: contains }] },
          select: spaceFullSelect,
          orderBy: { members: { _count: 'desc' } },
          take,
        })
      : [],
    want('events')
      ? prisma.event.findMany({
          where: {
            cancelledAt: null,
            endsAt: { gte: new Date(Date.now() - 30 * 86400000) },
            space: viewableSpaceWhere(viewer),
            OR: [{ title: contains }, { description: contains }, { location: contains }, { tags: { has: tag } }],
          },
          include: eventInclude,
          orderBy: { startsAt: 'asc' },
          take,
        })
      : [],
    want('posts')
      ? prisma.post.findMany({
          where: {
            deletedAt: null,
            body: contains,
            OR: [
              { spaceId: null, author: visibleProfileWhere(viewer, rel.connected) },
              { space: viewableSpaceWhere(viewer) },
            ],
          },
          include: postInclude,
          orderBy: { createdAt: 'desc' },
          take,
        })
      : [],
  ]);

  return {
    people: people.map(toUserMini),
    spaces: await serializeSpaces(spaces, viewer),
    events: await serializeEvents(events, viewer),
    posts: await serializePosts(posts, viewer),
  };
}
