import { randomInt } from 'node:crypto';
import { prisma } from '../../lib/prisma.js';

// No 0/O/1/I to keep serials readable when printed on the card.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomSerial() {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(0, ALPHABET.length)];
  return `PC-${s}`;
}

/** Student card serial "PC-XXXXXX", unique. */
export async function generateSerial(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const serial = randomSerial();
    const clash = await prisma.user.findUnique({ where: { serial }, select: { id: true } });
    if (!clash) return serial;
  }
  throw new Error('Could not generate a unique serial');
}
