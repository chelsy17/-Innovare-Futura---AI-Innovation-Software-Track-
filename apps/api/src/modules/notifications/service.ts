import type { Notification as NotificationRow, NotificationType, Prisma } from '@prisma/client';
import type { Notification, NotificationList, NotificationPayload } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { pageOf } from '../../lib/dto.js';
import { emitNotification } from '../../sockets/emit.js';

export function toNotification(n: NotificationRow): Notification {
  return {
    id: n.id,
    type: n.type,
    payload: n.payload as unknown as NotificationPayload,
    readAt: n.readAt?.toISOString() ?? null,
    createdAt: n.createdAt.toISOString(),
  };
}

/** Save a notification and push it to the user's socket room. Never notifies the actor themselves. */
export async function notify(userId: string, type: NotificationType, payload: NotificationPayload) {
  if (payload.actor && payload.actor.id === userId) return null;
  const row = await prisma.notification.create({
    data: { userId, type, payload: payload as unknown as Prisma.InputJsonValue },
  });
  const dto = toNotification(row);
  emitNotification(userId, dto);
  return dto;
}

export function unreadCount(userId: string) {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function list(userId: string, before: string | undefined, limit: number): Promise<NotificationList> {
  const rows = await prisma.notification.findMany({
    where: { userId, ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
  });
  const page = await pageOf(rows, limit, (r) => r.map(toNotification), (r) => r.createdAt);
  return { ...page, unread: await unreadCount(userId) };
}

export async function markRead(userId: string, ids?: string[]) {
  await prisma.notification.updateMany({
    where: { userId, readAt: null, ...(ids?.length ? { id: { in: ids } } : {}) },
    data: { readAt: new Date() },
  });
  return { unread: await unreadCount(userId) };
}
