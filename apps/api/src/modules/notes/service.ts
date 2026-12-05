import type { Prisma, WallPolicy } from '@prisma/client';
import type { z } from 'zod';
import type { WallNote } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { HttpError, forbidden, notFound } from '../../lib/http.js';
import { isMinorBirthYear } from '../../lib/constants.js';
import { asAccent, toUserMini, userMiniSelect } from '../../lib/dto.js';
import { RelationshipLoader, canSeeFull, type Viewer } from '../../lib/viewer.js';
import { notify } from '../notifications/service.js';
import type { createBody, updateBody } from './schemas.js';

type Owner = { id: string; visibility: 'CUNY' | 'CAMPUS' | 'CONNECTIONS'; campusId: string | null; wallPolicy: WallPolicy; birthYear: number };

/** Why the viewer can't post a note here, or null if they can. */
export function noteBlock(owner: Owner, viewer: Viewer, connected: Set<string>): HttpError | null {
  if (owner.id === viewer.id) return forbidden('You cannot leave a note on your own wall.');
  if (!canSeeFull(viewer, owner, connected)) return forbidden('This profile is not visible to you.');
  if (owner.wallPolicy === 'OFF') return forbidden('This student has turned wall notes off.', 'NOTES_OFF');
  if (isMinorBirthYear(owner.birthYear) && !connected.has(owner.id)) {
    return forbidden('Only connections can leave notes on this profile.', 'NOTES_CONNECTIONS_ONLY');
  }
  return null;
}

const noteInclude = { author: { select: userMiniSelect } } satisfies Prisma.WallNoteInclude;
type NoteRow = Prisma.WallNoteGetPayload<{ include: typeof noteInclude }>;

function toNote(n: NoteRow, viewer: Viewer): WallNote {
  const isOwner = n.profileUserId === viewer.id;
  return {
    id: n.id,
    body: n.body,
    color: n.color ? asAccent(n.color) : null,
    status: n.status,
    pinned: n.pinned,
    createdAt: n.createdAt.toISOString(),
    author: toUserMini(n.author),
    canModerate: isOwner,
    canDelete: isOwner || n.authorId === viewer.id,
  };
}

async function loadOwner(username: string) {
  const owner = await prisma.user.findUnique({
    where: { username },
    select: { id: true, username: true, displayName: true, visibility: true, campusId: true, wallPolicy: true, birthYear: true, emailVerified: true },
  });
  if (!owner?.emailVerified) throw notFound('Student');
  return owner;
}

/**
 * Owner sees everything (pinned first). Others see VISIBLE notes plus their own PENDING ones.
 */
export async function list(username: string, viewer: Viewer): Promise<WallNote[]> {
  const owner = await loadOwner(username);
  const rel = new RelationshipLoader(viewer.id);
  await rel.load();
  if (!canSeeFull(viewer, owner, rel.connected)) throw forbidden('This profile is not visible to you.');
  const isOwner = owner.id === viewer.id;
  const rows = await prisma.wallNote.findMany({
    where: {
      profileUserId: owner.id,
      ...(isOwner ? {} : { OR: [{ status: 'VISIBLE' }, { status: 'PENDING', authorId: viewer.id }] }),
    },
    include: noteInclude,
    orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
    take: 200,
  });
  return rows.map((n) => toNote(n, viewer));
}

export async function create(username: string, viewer: Viewer, input: z.infer<typeof createBody>): Promise<WallNote> {
  const owner = await loadOwner(username);
  const rel = new RelationshipLoader(viewer.id);
  await rel.load();
  const block = noteBlock(owner, viewer, rel.connected);
  if (block) throw block;

  const status = owner.wallPolicy === 'APPROVAL' ? 'PENDING' : 'VISIBLE';
  const note = await prisma.wallNote.create({
    data: { profileUserId: owner.id, authorId: viewer.id, body: input.body, color: input.color ?? null, status },
    include: noteInclude,
  });
  const actor = toUserMini(note.author);
  await notify(owner.id, status === 'PENDING' ? 'WALL_NOTE_PENDING' : 'WALL_NOTE', {
    message:
      status === 'PENDING'
        ? `${actor.displayName} left a note waiting for your approval`
        : `${actor.displayName} left a note on your wall`,
    link: `/u/${owner.username}#wall`,
    actor,
    noteId: note.id,
  });
  return toNote(note, viewer);
}

/** Owner only: approve (VISIBLE), hide (HIDDEN), pin/unpin. */
export async function update(id: string, viewer: Viewer, input: z.infer<typeof updateBody>): Promise<WallNote> {
  const note = await prisma.wallNote.findUnique({ where: { id } });
  if (!note) throw notFound('Note');
  if (note.profileUserId !== viewer.id) throw forbidden('Only the wall owner can change this note.');
  const saved = await prisma.wallNote.update({
    where: { id },
    data: { status: input.status, pinned: input.pinned },
    include: noteInclude,
  });
  return toNote(saved, viewer);
}

/** Owner or author. */
export async function remove(id: string, viewer: Viewer) {
  const note = await prisma.wallNote.findUnique({ where: { id } });
  if (!note) throw notFound('Note');
  if (note.profileUserId !== viewer.id && note.authorId !== viewer.id) throw forbidden('You cannot delete this note.');
  await prisma.wallNote.delete({ where: { id } });
  return { ok: true };
}
