/**
 * Viewer context: who is asking, their connections, and profile visibility rules.
 */
import type { Prisma, User, Visibility } from '@prisma/client';
import type { Relationship } from '@contract';
import { prisma } from './prisma.js';

export interface Viewer {
  id: string;
  campusId: string | null;
  role: 'STUDENT' | 'ADMIN';
}

export function viewerOf(user: User): Viewer {
  return { id: user.id, campusId: user.campusId, role: user.role };
}

/** Loads the viewer's connections and saved cards once per request. */
export class RelationshipLoader {
  private loaded: Promise<void> | null = null;
  readonly connected = new Set<string>();
  private outgoing = new Map<string, string>(); // otherUserId -> connectionId
  private incoming = new Map<string, string>();
  private accepted = new Map<string, string>();
  private saved = new Set<string>();

  constructor(private viewerId: string) {}

  load() {
    if (!this.loaded) {
      this.loaded = (async () => {
        const [conns, saves] = await Promise.all([
          prisma.connection.findMany({
            where: { OR: [{ requesterId: this.viewerId }, { addresseeId: this.viewerId }] },
            select: { id: true, requesterId: true, addresseeId: true, status: true },
          }),
          prisma.cardSave.findMany({ where: { userId: this.viewerId }, select: { savedUserId: true } }),
        ]);
        for (const c of conns) {
          const other = c.requesterId === this.viewerId ? c.addresseeId : c.requesterId;
          if (c.status === 'ACCEPTED') {
            this.accepted.set(other, c.id);
            this.connected.add(other);
          } else if (c.requesterId === this.viewerId) this.outgoing.set(other, c.id);
          else this.incoming.set(other, c.id);
        }
        for (const s of saves) this.saved.add(s.savedUserId);
      })();
    }
    return this.loaded;
  }

  async relationship(otherId: string): Promise<Relationship> {
    await this.load();
    if (otherId === this.viewerId) return { connection: 'SELF', connectionId: null, saved: false };
    const saved = this.saved.has(otherId);
    if (this.accepted.has(otherId)) return { connection: 'CONNECTED', connectionId: this.accepted.get(otherId)!, saved };
    if (this.outgoing.has(otherId)) return { connection: 'OUTGOING', connectionId: this.outgoing.get(otherId)!, saved };
    if (this.incoming.has(otherId)) return { connection: 'INCOMING', connectionId: this.incoming.get(otherId)!, saved };
    return { connection: 'NONE', connectionId: null, saved };
  }

  async isConnected(otherId: string) {
    await this.load();
    return this.connected.has(otherId);
  }
}

/** Can the viewer see this person's full profile? */
export function canSeeFull(
  viewer: Viewer,
  target: { id: string; visibility: Visibility; campusId: string | null },
  connected: Set<string>,
): boolean {
  if (viewer.id === target.id || viewer.role === 'ADMIN') return true;
  if (target.visibility === 'CUNY') return true;
  if (target.visibility === 'CAMPUS') return !!viewer.campusId && viewer.campusId === target.campusId;
  return connected.has(target.id);
}

/** Prisma filter: users whose profile the viewer may see in full. */
export function visibleProfileWhere(viewer: Viewer, connected: Set<string>): Prisma.UserWhereInput {
  const or: Prisma.UserWhereInput[] = [{ id: viewer.id }, { visibility: 'CUNY' }];
  if (viewer.campusId) or.push({ visibility: 'CAMPUS', campusId: viewer.campusId });
  if (connected.size) or.push({ visibility: 'CONNECTIONS', id: { in: [...connected] } });
  return { OR: or };
}

/** Prisma filter: users who are NOT minors (current year − birth year > 18). */
export function adultWhere(now = new Date()): Prisma.UserWhereInput {
  return { birthYear: { lt: now.getFullYear() - 18 } };
}
