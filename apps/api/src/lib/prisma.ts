import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  // Unexpected errors are logged by the Express error handler; set PRISMA_LOG=1 to see queries.
  log: process.env.PRISMA_LOG ? ['query', 'warn', 'error'] : ['warn'],
});
