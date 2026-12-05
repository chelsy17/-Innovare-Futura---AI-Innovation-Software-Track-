#!/usr/bin/env node
// One-time local setup: creates apps/api/.env with your Mac username and fresh secrets.
// Safe to re-run: it never overwrites an existing .env.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { userInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const apiDir = join(root, 'apps', 'api');
const envPath = join(apiDir, '.env');
const examplePath = join(apiDir, '.env.example');

mkdirSync(join(apiDir, 'uploads'), { recursive: true });

if (existsSync(envPath)) {
  console.log('apps/api/.env already exists, leaving it alone.');
  process.exit(0);
}

const user = userInfo().username;
const env = readFileSync(examplePath, 'utf8')
  .replace('YOUR_MAC_USERNAME', user)
  .replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${randomBytes(32).toString('hex')}`);

writeFileSync(envPath, env);
console.log(`Created apps/api/.env (database user: ${user}).`);
console.log('If your Postgres needs a password, edit DATABASE_URL in apps/api/.env.');
