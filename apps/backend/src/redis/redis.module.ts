import { Global, Module, Logger, OnApplicationShutdown, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export const REDIS_CLIENT = 'REDIS_CLIENT';

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): Redis => {
        const logger = new Logger('RedisModule');
        const host = configService.get<string>('REDIS_HOST', 'localhost');
        const port = configService.get<number>('REDIS_PORT', 6379);
        const password = configService.get<string>('REDIS_PASSWORD');

        const isUpstash = host.includes('upstash.io');

        const client = new Redis({
          host,
          port,
          password: password || undefined,
          lazyConnect: true,
          // Graceful reconnect so the app can still start even if Redis is down in dev
          maxRetriesPerRequest: 3,
          enableReadyCheck: false,
          // Upstash requires TLS (rediss://) — enable when not on localhost
          ...(isUpstash ? { tls: {} } : {}),
        });

        client.on('connect', () => logger.log(`Redis connected to ${host}:${port}`));
        client.on('error', (err) =>
          logger.warn(`Redis connection error: ${err.message}`),
        );

        return client;
      },
    },
  ],
  exports: [REDIS_CLIENT],
})
export class RedisModule implements OnApplicationShutdown {
  private readonly logger = new Logger(RedisModule.name);

  constructor(@Inject(REDIS_CLIENT) private readonly redisClient: Redis) {}

  async onApplicationShutdown() {
    try {
      if (this.redisClient && typeof this.redisClient.quit === 'function') {
        await this.redisClient.quit();
        this.logger.log('Redis client gracefully disconnected');
      }
    } catch {
      if (this.redisClient && typeof this.redisClient.disconnect === 'function') {
        this.redisClient.disconnect();
      }
    }
  }
}

