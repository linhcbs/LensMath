import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { prisma, PrismaClient } from '@lensmath/db';

@Injectable()
// Note: $connect() is intentionally omitted — Prisma lazy-connects on first query.
// This prevents the app from blocking at startup waiting for the DB handshake
// (which would cause Render to time out before the HTTP port is bound).
export class PrismaService implements OnModuleDestroy {
  // Expose the shared PrismaClient instance
  readonly client: PrismaClient = prisma;

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}
