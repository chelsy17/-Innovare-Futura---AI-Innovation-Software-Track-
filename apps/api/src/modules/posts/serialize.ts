import type { Prisma, ReactionKind } from '@prisma/client';
import type { Post, PostCounts, PostMeta, MediaItem } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { eventMiniSelect, spaceMiniSelect, toEventMini, toSpaceMini, toUserMini, userMiniSelect } from '../../lib/dto.js';
import type { Viewer } from '../../lib/viewer.js';
import { MODERATOR_ROLES, membershipsFor } from '../spaces/access.js';

export const postInclude = {
  author: { select: userMiniSelect },
  space: { select: { ...spaceMiniSelect, allowAnonymous: true } },
  event: { select: eventMiniSelect },
  _count: { select: { comments: { where: { deletedAt: null } } } },
} satisfies Prisma.PostInclude;

export type PostRow = Prisma.PostGetPayload<{ include: typeof postInclude }>;

export function emptyCounts(): PostCounts {
  return { likes: 0, up: 0, down: 0, score: 0, comments: 0 };
}

export async function reactionCounts(postIds: string[]) {
  const groups = postIds.length
    ? await prisma.reaction.groupBy({ by: ['postId', 'kind'], where: { postId: { in: postIds } }, _count: { _all: true } })
    : [];
  const map = new Map<string, { likes: number; up: number; down: number }>();
  for (const g of groups) {
    const c = map.get(g.postId) ?? { likes: 0, up: 0, down: 0 };
    if (g.kind === 'LIKE') c.likes = g._count._all;
    if (g.kind === 'UP') c.up = g._count._all;
    if (g.kind === 'DOWN') c.down = g._count._all;
    map.set(g.postId, c);
  }
  return map;
}

/**
 * Serialize posts for a viewer.
 * `neutral` = for socket broadcasts: no personal fields, anonymous authors always hidden.
 */
export async function serializePosts(rows: PostRow[], viewer: Viewer, opts: { neutral?: boolean } = {}): Promise<Post[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const spaceIds = [...new Set(rows.map((r) => r.spaceId).filter((s): s is string => !!s))];
  const [counts, mine, memberships] = await Promise.all([
    reactionCounts(ids),
    opts.neutral
      ? Promise.resolve([] as { postId: string; kind: ReactionKind }[])
      : prisma.reaction.findMany({ where: { userId: viewer.id, postId: { in: ids } }, select: { postId: true, kind: true } }),
    opts.neutral ? Promise.resolve(new Map()) : membershipsFor(viewer.id, spaceIds),
  ]);

  const myReactions = new Map<string, ReactionKind[]>();
  for (const r of mine) myReactions.set(r.postId, [...(myReactions.get(r.postId) ?? []), r.kind]);

  return rows.map((r) => {
    const m = r.spaceId ? memberships.get(r.spaceId) : null;
    const canModerate =
      !opts.neutral && (viewer.role === 'ADMIN' || (!!m && m.status === 'ACTIVE' && MODERATOR_ROLES.includes(m.role)));
    const isMine = !opts.neutral && r.authorId === viewer.id;
    const c = counts.get(r.id) ?? { likes: 0, up: 0, down: 0 };
    const showAuthor = !r.isAnonymous || isMine || canModerate;
    return {
      id: r.id,
      type: r.type,
      body: r.body,
      media: (r.media as unknown as MediaItem[]) ?? [],
      meta: (r.meta as unknown as PostMeta) ?? {},
      createdAt: r.createdAt.toISOString(),
      editedAt: r.editedAt?.toISOString() ?? null,
      isAnonymous: r.isAnonymous,
      author: showAuthor ? toUserMini(r.author) : null,
      postedAsSpace: r.space?.type === 'PAGE',
      space: r.space ? toSpaceMini(r.space) : null,
      event: r.event ? toEventMini(r.event) : null,
      counts: { ...c, score: c.up - c.down, comments: r._count.comments },
      myReactions: myReactions.get(r.id) ?? [],
      isMine,
      canEdit: isMine,
      canDelete: isMine || canModerate,
    } satisfies Post;
  });
}
