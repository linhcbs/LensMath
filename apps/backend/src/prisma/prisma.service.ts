import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { prisma, PrismaClient } from '@lensmath/db';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  // Expose the shared PrismaClient instance
  readonly client: PrismaClient = prisma;

  async onModuleInit() {
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}
