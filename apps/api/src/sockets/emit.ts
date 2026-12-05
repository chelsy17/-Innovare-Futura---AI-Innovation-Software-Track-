import type { Server } from 'socket.io';
import type { ClientToServerEvents, Notification, Post, ServerToClientEvents, UserBadge } from '@contract';

export type IO = Server<ClientToServerEvents, ServerToClientEvents>;

let io: IO | null = null;

export function setIO(server: IO) {
  io = server;
}

// All emitters are no-ops when Socket.IO isn't running (seed script, smoke tests).

export const rooms = {
  user: (id: string) => `user:${id}`,
  event: (id: string) => `event:${id}`,
  space: (slug: string) => `space:${slug}`,
};

export function emitNotification(userId: string, notification: Notification) {
  io?.to(rooms.user(userId)).emit('notification:new', notification);
}

export function emitBadgeEarned(userId: string, badge: UserBadge) {
  io?.to(rooms.user(userId)).emit('badge:earned', badge);
}

export function emitCheckinCount(eventId: string, count: number) {
  io?.to(rooms.event(eventId)).emit('event:checkin-count', { eventId, count });
}

export function emitNewPost(slug: string, post: Post) {
  io?.to(rooms.space(slug)).emit('post:new', { slug, post });
}
