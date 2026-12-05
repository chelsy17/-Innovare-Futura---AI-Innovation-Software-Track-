import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@contract';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { readCookie, verifySession } from '../lib/session.js';
import { SESSION_COOKIE } from '../lib/constants.js';
import { rooms, setIO, type IO } from './emit.js';

interface SocketData {
  userId: string;
}

/**
 * Rooms:
 *   user:<id>      joined automatically (notification:new, badge:earned)
 *   event:<id>     via 'event:watch'    (event:checkin-count)
 *   space:<slug>   via 'space:watch'    (post:new)
 */
export function initSockets(httpServer: HttpServer): IO {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(httpServer, {
    cors: { origin: env.WEB_ORIGIN, credentials: true },
  });

  // Authenticate with the same httpOnly session cookie as the REST API.
  io.use(async (socket, next) => {
    const userId = verifySession(readCookie(socket.handshake.headers.cookie, SESSION_COOKIE));
    if (!userId) return next(new Error('UNAUTHENTICATED'));
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, emailVerified: true } });
    if (!user?.emailVerified) return next(new Error('UNAUTHENTICATED'));
    socket.data.userId = user.id;
    next();
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId;
    socket.join(rooms.user(userId));

    socket.on('event:watch', async (eventId, ack) => {
      try {
        const event = await prisma.event.findUnique({
          where: { id: String(eventId) },
          select: { id: true, space: { select: { visibility: true, members: { where: { userId, status: 'ACTIVE' }, select: { id: true } } } } },
        });
        if (!event) return ack?.({ ok: false, error: 'NOT_FOUND' });
        if (event.space.visibility === 'PRIVATE' && event.space.members.length === 0) {
          return ack?.({ ok: false, error: 'FORBIDDEN' });
        }
        await socket.join(rooms.event(event.id));
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, error: 'INTERNAL' });
      }
    });

    socket.on('event:unwatch', (eventId) => {
      socket.leave(rooms.event(String(eventId)));
    });

    socket.on('space:watch', async (slug, ack) => {
      try {
        const space = await prisma.space.findUnique({
          where: { slug: String(slug) },
          select: { slug: true, visibility: true, members: { where: { userId, status: 'ACTIVE' }, select: { id: true } } },
        });
        if (!space) return ack?.({ ok: false, error: 'NOT_FOUND' });
        if (space.visibility === 'PRIVATE' && space.members.length === 0) return ack?.({ ok: false, error: 'FORBIDDEN' });
        await socket.join(rooms.space(space.slug));
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, error: 'INTERNAL' });
      }
    });

    socket.on('space:unwatch', (slug) => {
      socket.leave(rooms.space(String(slug)));
    });
  });

  setIO(io as unknown as IO);
  return io as unknown as IO;
}
