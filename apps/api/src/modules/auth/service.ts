import bcrypt from 'bcryptjs';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import type { z } from 'zod';
import type { SignupResult } from '@contract';
import { prisma } from '../../lib/prisma.js';
import { HttpError, badRequest, conflict } from '../../lib/http.js';
import { RESERVED_USERNAMES, VERIFY_CODE_TTL_MS, VERIFY_MAX_ATTEMPTS } from '../../lib/constants.js';
import { sendVerificationCode, verificationHint } from '../../lib/mailer.js';
import { emailSchema, type loginBody, type signupBody, type verifyBody } from './schemas.js';
import { generateSerial } from '../users/serial.js';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
// Used to keep login timing similar when the email doesn't exist.
const DUMMY_HASH = bcrypt.hashSync('planet-cuny-dummy-password', 10);

function newCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

async function issueCode(userId: string, email: string) {
  const code = newCode();
  await prisma.user.update({
    where: { id: userId },
    data: { verifyCodeHash: sha256(code), verifyCodeExpires: new Date(Date.now() + VERIFY_CODE_TTL_MS), verifyAttempts: 0 },
  });
  await sendVerificationCode(email, code);
}

export async function signup(input: z.infer<typeof signupBody>): Promise<SignupResult> {
  const domainCheck = emailSchema.safeParse(input.email);
  if (!domainCheck.success) throw badRequest('EMAIL_DOMAIN', 'Use your CUNY email (it must end in cuny.edu).');
  if (RESERVED_USERNAMES.has(input.username)) throw badRequest('USERNAME_RESERVED', 'That username is reserved.');

  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing?.emailVerified) throw conflict('EMAIL_TAKEN', 'An account with this email already exists. Try logging in.');

  const taken = await prisma.user.findUnique({ where: { username: input.username }, select: { id: true } });
  if (taken && taken.id !== existing?.id) throw conflict('USERNAME_TAKEN', 'That username is taken.');

  const passwordHash = await bcrypt.hash(input.password, 10);
  const data = {
    passwordHash,
    username: input.username,
    displayName: input.displayName,
    birthYear: input.birthYear,
  };

  const user = existing
    ? await prisma.user.update({ where: { id: existing.id }, data })
    : await prisma.user.create({ data: { ...data, email: input.email, serial: await generateSerial() } });

  await issueCode(user.id, user.email);
  return { email: user.email, hint: verificationHint() };
}

/** Returns the verified user's id. */
export async function verify(input: z.infer<typeof verifyBody>): Promise<string> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !user.verifyCodeHash || !user.verifyCodeExpires) {
    if (user?.emailVerified) throw badRequest('INVALID_CODE', 'This email is already verified. Please log in.');
    throw badRequest('INVALID_CODE', 'That code is not valid. Request a new one.');
  }
  if (user.verifyAttempts >= VERIFY_MAX_ATTEMPTS) {
    throw new HttpError(429, 'TOO_MANY_ATTEMPTS', 'Too many wrong codes. Request a new code.');
  }
  if (user.verifyCodeExpires < new Date()) throw badRequest('CODE_EXPIRED', 'That code expired. Request a new one.');

  const a = Buffer.from(sha256(input.code));
  const b = Buffer.from(user.verifyCodeHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await prisma.user.update({ where: { id: user.id }, data: { verifyAttempts: { increment: 1 } } });
    throw badRequest('INVALID_CODE', 'That code is not right. Check it and try again.');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerified: true, verifyCodeHash: null, verifyCodeExpires: null, verifyAttempts: 0 },
  });
  return user.id;
}

export async function resend(email: string): Promise<SignupResult> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.emailVerified) await issueCode(user.id, user.email);
  // Same response either way so this can't be used to discover accounts.
  return { email, hint: verificationHint() };
}

/** Returns the user id on success. */
export async function login(input: z.infer<typeof loginBody>): Promise<string> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const valid = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  if (!user.emailVerified) {
    await issueCode(user.id, user.email);
    throw new HttpError(403, 'EMAIL_NOT_VERIFIED', `Verify your email first. ${verificationHint()}`);
  }
  return user.id;
}
