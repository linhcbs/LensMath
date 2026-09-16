import { PrismaClient } from '@prisma/client';

// Re-export everything from Prisma client
export * from '@prisma/client';

// Explicitly re-export enums to guarantee resolution under nodenext moduleResolution.
// The transitive chain @prisma/client -> .prisma/client can sometimes confuse the TS language server.
export { UserRole, PostStatus, BadgeRuleType, ReportStatus } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
