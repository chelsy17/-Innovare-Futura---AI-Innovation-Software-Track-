import { createServer } from 'node:http';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { initSockets } from './sockets/index.js';
import { prisma } from './lib/prisma.js';

const app = createApp();
const httpServer = createServer(app);
initSockets(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`\n  PLANET CUNY API  ·  http://localhost:${env.PORT}/api/health`);
  console.log(`  Socket.IO        ·  ws://localhost:${env.PORT}/socket.io`);
  console.log(`  Email            ·  ${env.SMTP_HOST ? `SMTP ${env.SMTP_HOST}` : 'codes print here in the terminal'}\n`);
});

async function shutdown() {
  httpServer.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
