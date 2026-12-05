import type { Prisma } from '@prisma/client';
import type { z } from 'zod';
import type { Comment, Page, Post, ReactionResult } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { badRequest, forbidden, notFound } from '../../lib/http.js';
import { TRENDING_DAYS } from '../../lib/constants.js';
import { pageOf, toUserMini, userMiniSelect } from '../../lib/dto.js';
import { RelationshipLoader, canSeeFull, visibleProfileWhere, type Viewer } from '../../lib/viewer.js';
import { emitNewPost } from '../../sockets/emit.js';
import { checkAchievements } from '../badges/service.js';
import { notify } from '../notifications/service.js';
import { computePermissions, loadSpace, membershipsFor } from '../spaces/access.js';
import { postInclude, reactionCounts, serializePosts } from './serialize.js';
import type { commentBody, createPostBody, updatePostBody } from './schemas.js';

// ─── Visibility ─────────────────────────────────────────────────────────

/** Posts the viewer may see: public spaces, spaces they belong to, and profiles they can see. */
async function visiblePostWhere(viewer: Viewer, rel: RelationshipLoader): Promise<Prisma.PostWhereInput> {
  await rel.load();
  const or: Prisma.PostWhereInput[] = [
    { spaceId: null, author: visibleProfileWhere(viewer, rel.connected) },
    { space: { visibility: 'PUBLIC' } },
    { space: { members: { some: { userId: viewer.id, status: 'ACTIVE' } } } },
  ];
  return { deletedAt: null, OR: viewer.role === 'ADMIN' ? [{}] : or };
}

/** Load one post the viewer can see, with what they may do to it. */
async function loadVisiblePost(id: string, viewer: Viewer) {
  const row = await prisma.post.findUnique({
    where: { id },
    include: { ...postInclude, space: { select: { ...postInclude.space.select, visibility: true, joinPolicy: true } } },
  });
  if (!row || row.deletedAt) throw notFound('Post');

  let canModerate = viewer.role === 'ADMIN';
  if (row.space) {
    const m = (await membershipsFor(viewer.id, [row.space.id])).get(row.space.id) ?? null;
    const perms = computePermissions(row.space, m, viewer);
    if (!perms.canView) throw notFound('Post');
    canModerate = perms.canModerate;
  } else {
    const author = await prisma.user.findUniqueOrThrow({ where: { id: row.authorId }, select: { id: true, visibility: true, campusId: true } });
    const rel = new RelationshipLoader(viewer.id);
    await rel.load();
    if (!canSeeFull(viewer, author, rel.connected)) throw notFound('Post');
  }
  return { row, canModerate };
}

// ─── Feeds and lists ────────────────────────────────────────────────────

export async function feed(viewer: Viewer, tab: 'following' | 'campus' | 'all' | 'trending', before: string | undefined, limit: number): Promise<Page<Post>> {
  const rel = new RelationshipLoader(viewer.id);
  const visible = await visiblePostWhere(viewer, rel);

  if (tab === 'trending') {
    const since = new Date(Date.now() - TRENDING_DAYS * 24 * 60 * 60 * 1000);
    const rows = await prisma.post.findMany({
      where: { AND: [visible, { createdAt: { gte: since } }] },
      include: postInclude,
      orderBy: { createdAt: 'desc' },
      take: 300,
    });
    const posts = await serializePosts(rows, viewer);
    const rank = (p: Post) => p.counts.score + p.counts.likes + 2 * p.counts.comments;
    posts.sort((a, b) => rank(b) - rank(a) || b.createdAt.localeCompare(a.createdAt));
    return { items: posts.slice(0, limit), nextCursor: null };
  }

  let scope: Prisma.PostWhereInput = {};
  if (tab === 'following') {
    const memberships = await prisma.spaceMember.findMany({ where: { userId: viewer.id, status: 'ACTIVE' }, select: { spaceId: true } });
    scope = {
      OR: [
        { authorId: viewer.id },
        { spaceId: null, authorId: { in: [...rel.connected] } },
        { spaceId: { in: memberships.map((m) => m.spaceId) } },
      ],
    };
  } else if (tab === 'campus') {
    if (!viewer.campusId) return { items: [], nextCursor: null };
    scope = { OR: [{ space: { campusId: viewer.campusId } }, { spaceId: null, author: { campusId: viewer.campusId } }] };
  }

  const rows = await prisma.post.findMany({
    where: { AND: [visible, scope, before ? { createdAt: { lt: new Date(before) } } : {}] },
    include: postInclude,
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
  });
  return pageOf(rows, limit, (r) => serializePosts(r, viewer), (r) => r.createdAt);
}

export async function listSpacePosts(slug: string, viewer: Viewer, before: string | undefined, limit: number): Promise<Page<Post>> {
  const { row, perms } = await loadSpace(slug, viewer);
  if (!perms.canView) throw forbidden('Posts in this private group are only visible to members.');
  const rows = await prisma.post.findMany({
    where: { spaceId: row.id, deletedAt: null, ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
    include: postInclude,
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
  });
  return pageOf(rows, limit, (r) => serializePosts(r, viewer), (r) => r.createdAt);
}

/** Profile posts (spaceId null) by a user. Caller must check profile visibility. */
export async function listProfilePosts(authorId: string, viewer: Viewer, before: string | undefined, limit: number): Promise<Page<Post>> {
  const rows = await prisma.post.findMany({
    where: { authorId, spaceId: null, deletedAt: null, ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
    include: postInclude,
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
  });
  return pageOf(rows, limit, (r) => serializePosts(r, viewer), (r) => r.createdAt);
}

export async function getPost(id: string, viewer: Viewer): Promise<Post> {
  const { row } = await loadVisiblePost(id, viewer);
  const [post] = await serializePosts([row], viewer);
  return post!;
}

// ─── Create / edit / delete ─────────────────────────────────────────────

async function normalizeInput(input: z.infer<typeof createPostBody>, viewer: Viewer) {
  const meta: { lostFound?: Prisma.InputJsonObject; scholarship?: Prisma.InputJsonObject } = {};
  if (input.type === 'LOST_FOUND') {
    if (!input.meta.lostFound) throw badRequest('VALIDATION_ERROR', 'Lost & Found posts need meta.lostFound.status (LOST or FOUND).');
    meta.lostFound = input.meta.lostFound;
  }
  if (input.type === 'SCHOLARSHIP' && input.meta.scholarship) meta.scholarship = input.meta.scholarship;

  let eventId: string | null = null;
  if (input.type === 'EVENT_SHARE') {
    if (!input.eventId) throw badRequest('VALIDATION_ERROR', 'Event shares need an eventId.');
    const event = await prisma.event.findUnique({
      where: { id: input.eventId },
      select: { id: true, cancelledAt: true, space: { select: { visibility: true, members: { where: { userId: viewer.id, status: 'ACTIVE' }, select: { id: true } } } } },
    });
    if (!event || event.cancelledAt) throw notFound('Event');
    if (event.space.visibility === 'PRIVATE' && !event.space.members.length) throw notFound('Event');
    eventId = event.id;
  }
  return { meta, eventId };
}

async function afterCreate(postId: string, viewer: Viewer, slug: string | null) {
  await checkAchievements(viewer.id, 'post');
  const row = await prisma.post.findUniqueOrThrow({ where: { id: postId }, include: postInclude });
  if (slug) {
    const [neutral] = await serializePosts([row], viewer, { neutral: true });
    emitNewPost(slug, neutral!);
  }
  const [post] = await serializePosts([row], viewer);
  return post!;
}

/** Post to your own profile. */
export async function createProfilePost(viewer: Viewer, input: z.infer<typeof createPostBody>): Promise<Post> {
  if (input.isAnonymous) throw badRequest('VALIDATION_ERROR', 'Anonymous posts are only allowed in forums that allow them.');
  const { meta, eventId } = await normalizeInput(input, viewer);
  const created = await prisma.post.create({
    data: { authorId: viewer.id, spaceId: null, type: input.type, body: input.body, media: input.media, meta, eventId },
  });
  return afterCreate(created.id, viewer, null);
}

export async function createSpacePost(slug: string, viewer: Viewer, input: z.infer<typeof createPostBody>): Promise<Post> {
  const { row, membership, perms } = await loadSpace(slug, viewer);
  if (!perms.canPost) {
    throw forbidden(row.type === 'PAGE' ? 'Only page admins and editors can post here.' : 'Join this group to post.');
  }
  if (input.isAnonymous && !perms.canPostAnonymously) {
    throw badRequest('VALIDATION_ERROR', 'Anonymous posting is not enabled in this space.');
  }
  if (!membership) {
    // Forums: posting joins you automatically.
    await prisma.spaceMember.create({ data: { spaceId: row.id, userId: viewer.id, role: 'MEMBER', status: 'ACTIVE' } });
  }
  const { meta, eventId } = await normalizeInput(input, viewer);
  const created = await prisma.post.create({
    data: {
      authorId: viewer.id,
      spaceId: row.id,
      type: input.type,
      body: input.body,
      media: input.media,
      meta,
      eventId,
      isAnonymous: input.isAnonymous,
    },
  });
  return afterCreate(created.id, viewer, row.slug);
}

export async function updatePost(id: string, viewer: Viewer, input: z.infer<typeof updatePostBody>): Promise<Post> {
  const { row } = await loadVisiblePost(id, viewer);
  if (row.authorId !== viewer.id) throw forbidden('Only the author can edit this post.');
  const meta = input.meta
    ? {
        ...(row.type === 'LOST_FOUND' && input.meta.lostFound ? { lostFound: input.meta.lostFound } : {}),
        ...(row.type === 'SCHOLARSHIP' && input.meta.scholarship ? { scholarship: input.meta.scholarship } : {}),
      }
    : undefined;
  await prisma.post.update({ where: { id }, data: { body: input.body, meta, editedAt: new Date() } });
  return getPost(id, viewer);
}

export async function deletePost(id: string, viewer: Viewer) {
  const { row, canModerate } = await loadVisiblePost(id, viewer);
  if (row.authorId !== viewer.id && !canModerate) throw forbidden('You cannot delete this post.');
  await prisma.post.update({ where: { id }, data: { deletedAt: new Date() } });
  return { ok: true };
}

// ─── Reactions ──────────────────────────────────────────────────────────

/** Toggle a reaction. UP and DOWN are mutually exclusive; LIKE is independent. */
export async function react(id: string, viewer: Viewer, kind: 'LIKE' | 'UP' | 'DOWN'): Promise<ReactionResult> {
  await loadVisiblePost(id, viewer);
  const existing = await prisma.reaction.findUnique({ where: { userId_postId_kind: { userId: viewer.id, postId: id, kind } } });
  if (existing) {
    await prisma.reaction.delete({ where: { id: existing.id } });
  } else {
    const opposite = kind === 'UP' ? 'DOWN' : kind === 'DOWN' ? 'UP' : null;
    await prisma.$transaction([
      ...(opposite ? [prisma.reaction.deleteMany({ where: { userId: viewer.id, postId: id, kind: opposite } })] : []),
      prisma.reaction.create({ data: { userId: viewer.id, postId: id, kind } }),
    ]);
  }
  const [counts, mine, comments] = await Promise.all([
    reactionCounts([id]),
    prisma.reaction.findMany({ where: { userId: viewer.id, postId: id }, select: { kind: true } }),
    prisma.comment.count({ where: { postId: id, deletedAt: null } }),
  ]);
  const c = counts.get(id) ?? { likes: 0, up: 0, down: 0 };
  return { counts: { ...c, score: c.up - c.down, comments }, myReactions: mine.map((m) => m.kind) };
}

// ─── Comments ───────────────────────────────────────────────────────────

const commentInclude = { author: { select: userMiniSelect } } satisfies Prisma.CommentInclude;

export async function listComments(postId: string, viewer: Viewer): Promise<Comment[]> {
  const { canModerate } = await loadVisiblePost(postId, viewer);
  const rows = await prisma.comment.findMany({
    where: { postId },
    include: commentInclude,
    orderBy: { createdAt: 'asc' },
    take: 1000,
  });

  const nodes = new Map<string, Comment>();
  for (const r of rows) {
    const isMine = r.authorId === viewer.id;
    const deleted = !!r.deletedAt;
    nodes.set(r.id, {
      id: r.id,
      postId: r.postId,
      parentId: r.parentId,
      body: deleted ? '[deleted]' : r.body,
      deleted,
      isAnonymous: r.isAnonymous,
      author: deleted || (r.isAnonymous && !isMine && !canModerate) ? null : toUserMini(r.author),
      createdAt: r.createdAt.toISOString(),
      isMine: isMine && !deleted,
      canDelete: !deleted && (isMine || canModerate),
      replies: [],
    });
  }
  const roots: Comment[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    (parent ? parent.replies : roots).push(node);
  }
  // Drop deleted comments that have no replies left.
  const prune = (list: Comment[]): Comment[] =>
    list.filter((c) => {
      c.replies = prune(c.replies);
      return !c.deleted || c.replies.length > 0;
    });
  return prune(roots);
}

export async function addComment(postId: string, viewer: Viewer, input: z.infer<typeof commentBody>): Promise<Comment> {
  const { row } = await loadVisiblePost(postId, viewer);
  if (input.isAnonymous && !(row.space?.forumMode && row.space.allowAnonymous)) {
    throw badRequest('VALIDATION_ERROR', 'Anonymous comments are only allowed in forums that allow them.');
  }
  let parentAuthorId: string | null = null;
  if (input.parentId) {
    const parent = await prisma.comment.findUnique({ where: { id: input.parentId }, select: { postId: true, authorId: true, deletedAt: true } });
    if (!parent || parent.postId !== postId || parent.deletedAt) throw badRequest('VALIDATION_ERROR', 'You are replying to a comment that no longer exists.');
    parentAuthorId = parent.authorId;
  }

  const created = await prisma.comment.create({
    data: { postId, authorId: viewer.id, parentId: input.parentId ?? null, body: input.body, isAnonymous: input.isAnonymous },
    include: commentInclude,
  });

  const actor = input.isAnonymous ? undefined : toUserMini(created.author);
  const who = actor ? actor.displayName : 'Someone';
  const link = `/posts/${postId}`;
  if (parentAuthorId) {
    await notify(parentAuthorId, 'COMMENT_REPLY', { message: `${who} replied to your comment`, link, postId, ...(actor ? { actor } : {}) });
  }
  if (row.authorId !== parentAuthorId && row.authorId !== viewer.id) {
    await notify(row.authorId, 'POST_COMMENT', { message: `${who} commented on your post`, link, postId, ...(actor ? { actor } : {}) });
  }

  return {
    id: created.id,
    postId,
    parentId: created.parentId,
    body: created.body,
    deleted: false,
    isAnonymous: created.isAnonymous,
    author: toUserMini(created.author),
    createdAt: created.createdAt.toISOString(),
    isMine: true,
    canDelete: true,
    replies: [],
  };
}

export async function deleteComment(id: string, viewer: Viewer) {
  const comment = await prisma.comment.findUnique({ where: { id }, select: { postId: true, authorId: true, deletedAt: true } });
  if (!comment || comment.deletedAt) throw notFound('Comment');
  const { canModerate } = await loadVisiblePost(comment.postId, viewer);
  if (comment.authorId !== viewer.id && !canModerate) throw forbidden('You cannot delete this comment.');
  await prisma.comment.update({ where: { id }, data: { deletedAt: new Date() } });
  return { ok: true };
}

