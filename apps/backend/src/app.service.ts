import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  getHello(): string {
    return 'Welcome to LensMath API!';
  }

  async checkHealth() {
    try {
      // Execute a simple query to verify DB connection
      await this.prisma.client.$queryRaw`SELECT 1`;
      return {
        status: 'OK',
        database: 'CONNECTED',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'ERROR',
        database: 'DISCONNECTED',
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }
}
