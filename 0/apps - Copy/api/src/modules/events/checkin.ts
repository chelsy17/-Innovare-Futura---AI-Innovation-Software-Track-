/**
 * Check-in secrets.
 *  QR:     token = HMAC-SHA256(event secret, "<eventId>:<30-second slot>"), base64url, 22 chars.
 *          The current and previous slot are accepted (so a scan right at rotation still works).
 *  CODE:   a fixed 6-digit code per event, announced by the organizer.
 *  BUTTON: honor mode, only inside the check-in window.
 */
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { QR_SLOT_SECONDS } from '../../lib/constants.js';

const SLOT_MS = QR_SLOT_SECONDS * 1000;

export const slotOf = (ms = Date.now()) => Math.floor(ms / SLOT_MS);
export const slotEndsAt = (slot: number) => new Date((slot + 1) * SLOT_MS);

export function qrToken(secret: string, eventId: string, slot: number) {
  return createHmac('sha256', secret).update(`${eventId}:${slot}`).digest('base64url').slice(0, 22);
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function verifyQrToken(secret: string, eventId: string, token: string, now = Date.now()) {
  const slot = slotOf(now);
  return [slot, slot - 1].some((s) => safeEqual(qrToken(secret, eventId, s), token));
}

export function verifyCode(expected: string, given: string) {
  return safeEqual(expected, given.trim());
}

export const newCheckinSecret = () => randomBytes(32).toString('hex');
export const newCheckinCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');
