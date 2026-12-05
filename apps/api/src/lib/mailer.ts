import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transport = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })
  : null;

/**
 * Development: prints the code in the API terminal.
 * If SMTP_HOST is set: sends a real email instead.
 */
export async function sendVerificationCode(email: string, code: string) {
  if (!transport) {
    const line = '─'.repeat(46);
    console.log(`\n┌${line}┐`);
    console.log(`│  PLANET CUNY · verification code              │`);
    console.log(`│  to:   ${email.padEnd(38).slice(0, 38)}│`);
    console.log(`│  code: ${code}                                │`);
    console.log(`│  (expires in 15 minutes)                      │`);
    console.log(`└${line}┘\n`);
    return;
  }
  await transport.sendMail({
    from: env.SMTP_FROM,
    to: email,
    subject: `Your Planet CUNY code: ${code}`,
    text: `Your Planet CUNY verification code is ${code}. It expires in 15 minutes.\n\nPlanet CUNY is a student project, not affiliated with or endorsed by The City University of New York.`,
  });
}

export const verificationHint = () =>
  transport ? 'We emailed you a 6-digit code.' : 'Development mode: your 6-digit code is printed in the API terminal.';
