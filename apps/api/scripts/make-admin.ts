/**
 * Make an account a Planet CUNY site admin (or turn it back into a student).
 * Site admins can manage every station: change roles, create events, moderate.
 *
 *   cd apps/api
 *   npx tsx scripts/make-admin.ts maya.demo@login.cuny.edu          → ADMIN
 *   npx tsx scripts/make-admin.ts maya.demo@login.cuny.edu --remove → STUDENT
 *   npx tsx scripts/make-admin.ts --list                            → show current admins
 */
import '../src/config/env.js';
import { prisma } from '../src/lib/prisma.js';

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--list') || args.length === 0) {
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { email: true, username: true, displayName: true } });
    console.log(admins.length ? 'Site admins:' : 'No site admins yet.');
    for (const a of admins) console.log(`  ${a.displayName} (@${a.username}) ${a.email}`);
    if (args.length === 0) console.log('\nUsage: npx tsx scripts/make-admin.ts <email or username> [--remove]');
    return;
  }

  const who = args.find((a) => !a.startsWith('--'))!.toLowerCase().replace(/^@/, '');
  const role = args.includes('--remove') ? 'STUDENT' : 'ADMIN';
  const user = await prisma.user.findFirst({ where: { OR: [{ email: who }, { username: who }] } });
  if (!user) {
    console.error(`No account found for "${who}".`);
    process.exitCode = 1;
    return;
  }
  await prisma.user.update({ where: { id: user.id }, data: { role } });
  console.log(`${user.displayName} (@${user.username}) is now ${role === 'ADMIN' ? 'a site admin' : 'a regular student'}. Sign out and back in to see the change.`);
}

main().finally(() => prisma.$disconnect());
