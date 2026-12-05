/**
 * Planet CUNY real-time client (Socket.IO). One shared connection per tab.
 *
 *   connectSocket()                 after login/verify (the cookie authenticates the socket)
 *   disconnectSocket()              after logout
 *   onNotification(cb)              user:<id> room, joined automatically
 *   onBadgeEarned(cb)               user:<id> room
 *   watchEvent(eventId, cb)         event:<id> room → live check-in count
 *   watchSpace(slug, cb)            space:<slug> room → new posts
 *   onConnectionChange(cb)          connected / disconnected
 *
 * Every function returns an unsubscribe function: call it in your useEffect cleanup.
 * Rooms are re-joined automatically after a reconnect.
 */
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ID, Notification, Post, ServerToClientEvents, UserBadge } from './types';

export type PlanetSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: PlanetSocket | null = null;
const watchedEvents = new Map<ID, number>(); // eventId -> subscriber count
const watchedSpaces = new Map<string, number>();

function getSocket(): PlanetSocket {
  if (!socket) {
    // Same origin: Vite proxies /socket.io to the API, so the session cookie is sent.
    socket = io({ path: '/socket.io', withCredentials: true, autoConnect: false, transports: ['websocket', 'polling'] });
    socket.on('connect', () => {
      for (const id of watchedEvents.keys()) socket!.emit('event:watch', id);
      for (const slug of watchedSpaces.keys()) socket!.emit('space:watch', slug);
    });
  }
  return socket;
}

/** Connect (or reconnect with the current cookie). Safe to call more than once. */
export function connectSocket() {
  const s = getSocket();
  if (s.connected) s.disconnect();
  s.connect();
}

export function disconnectSocket() {
  socket?.disconnect();
}

export function isSocketConnected() {
  return !!socket?.connected;
}

export function onConnectionChange(cb: (connected: boolean) => void): () => void {
  const s = getSocket();
  const up = () => cb(true);
  const down = () => cb(false);
  s.on('connect', up);
  s.on('disconnect', down);
  s.on('connect_error', down);
  cb(s.connected);
  return () => {
    s.off('connect', up);
    s.off('disconnect', down);
    s.off('connect_error', down);
  };
}

export function onNotification(cb: (n: Notification) => void): () => void {
  const s = getSocket();
  s.on('notification:new', cb);
  return () => void s.off('notification:new', cb);
}

export function onBadgeEarned(cb: (b: UserBadge) => void): () => void {
  const s = getSocket();
  s.on('badge:earned', cb);
  return () => void s.off('badge:earned', cb);
}

/** Live check-in count for one event. */
export function watchEvent(eventId: ID, onCount: (count: number) => void): () => void {
  const s = getSocket();
  const handler = (p: { eventId: ID; count: number }) => {
    if (p.eventId === eventId) onCount(p.count);
  };
  s.on('event:checkin-count', handler);
  const n = watchedEvents.get(eventId) ?? 0;
  watchedEvents.set(eventId, n + 1);
  if (n === 0 && s.connected) s.emit('event:watch', eventId);
  return () => {
    s.off('event:checkin-count', handler);
    const left = (watchedEvents.get(eventId) ?? 1) - 1;
    if (left <= 0) {
      watchedEvents.delete(eventId);
      if (s.connected) s.emit('event:unwatch', eventId);
    } else watchedEvents.set(eventId, left);
  };
}

/** New posts in one space. The post is viewer-neutral: refetch for myReactions/permissions. */
export function watchSpace(slug: string, onPost: (post: Post) => void): () => void {
  const s = getSocket();
  const handler = (p: { slug: string; post: Post }) => {
    if (p.slug === slug) onPost(p.post);
  };
  s.on('post:new', handler);
  const n = watchedSpaces.get(slug) ?? 0;
  watchedSpaces.set(slug, n + 1);
  if (n === 0 && s.connected) s.emit('space:watch', slug);
  return () => {
    s.off('post:new', handler);
    const left = (watchedSpaces.get(slug) ?? 1) - 1;
    if (left <= 0) {
      watchedSpaces.delete(slug);
      if (s.connected) s.emit('space:unwatch', slug);
    } else watchedSpaces.set(slug, left);
  };
}
