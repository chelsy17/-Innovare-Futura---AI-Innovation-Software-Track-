import { config as loadDotenv } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

/** Absolute path of apps/api, regardless of where the process was started. */
export const API_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

// .env.local is for secrets on this machine only (git-ignored). It wins over .env, which is committed.
loadDotenv({ path: resolve(API_ROOT, '.env.local') });
loadDotenv({ path: resolve(API_ROOT, '.env') });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is missing. Run `npm run setup` from the repo root.'),
  PORT: z.coerce.number().int().default(4000),
  WEB_ORIGIN: z.string().default('http://localhost:5173'),
  SESSION_SECRET: z.string().min(16, 'SESSION_SECRET must be at least 16 characters.'),
  APP_TIMEZONE: z.string().default('America/New_York'),
  UPLOAD_DIR: z.string().default('./uploads'),
  SMTP_HOST: z.string().optional().transform((v) => (v ? v : undefined)),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: z.string().optional().transform((v) => (v ? v : undefined)),
  SMTP_PASS: z.string().optional().transform((v) => (v ? v : undefined)),
  SMTP_FROM: z.string().default('Planet CUNY <no-reply@planetcuny.local>'),

  // Rover assistant (Ollama). Secrets (OLLAMA_CF_*) belong in .env.local.
  OLLAMA_URL: z.string().url().default('https://ollama-pcuny.mipilar.com'),
  OLLAMA_MODEL: z.string().min(1).default('phi3:mini'),
  OLLAMA_FALLBACK_URL: z.string().default('http://localhost:11434').transform((v) => (v ? v : undefined)),
  OLLAMA_FALLBACK_MODEL: z.string().optional().transform((v) => (v ? v : undefined)),
  OLLAMA_CF_CLIENT_ID: z.string().optional().transform((v) => (v ? v : undefined)),
  OLLAMA_CF_CLIENT_SECRET: z.string().optional().transform((v) => (v ? v : undefined)),
  OLLAMA_TIMEOUT_MS: z.coerce.number().int().min(5000).default(90000),
  AI_WEB_LOOKUP: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('\n✖ Invalid API configuration (apps/api/.env):');
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  console.error('');
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
  uploadDir: resolve(API_ROOT, parsed.data.UPLOAD_DIR),
};

// "Today" and "this week" are computed in the campus time zone.
process.env.TZ = env.APP_TIMEZONE;
