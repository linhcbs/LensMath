import * as dns from 'node:dns';
import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';

import helmet from 'helmet';

// Force IPv4 first for all DNS lookups (prevents ENETUNREACH errors on cloud hosts like Render)
dns.setDefaultResultOrder('ipv4first');

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  // 🚨 CRITICAL: Refuse to start in production with default/weak secrets
  if (process.env.NODE_ENV === 'production') {
    const jwtSecret = process.env.JWT_SECRET ?? '';
    const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET ?? '';
    if (jwtSecret.includes('change_me') || jwtRefreshSecret.includes('change_me')) {
      throw new Error(
        '🚫 JWT_SECRET / JWT_REFRESH_SECRET chứa giá trị mặc định "change_me". ' +
        'Vui lòng đặt secrets mạnh trước khi khởi động production!',
      );
    }
  }

  const app = await NestFactory.create(AppModule);

  // Security headers with Helmet
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false, // Handled per-route or on frontend
    }),
  );
  
  // Enable global API prefix
  app.setGlobalPrefix('api');

  // Enable global validation pipe with automatic transformation & whitelisting
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Secure CORS configuration
  const isProd = process.env.NODE_ENV === 'production';
  const configuredOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((url) => url.trim().replace(/\/$/, ''))
    : ['http://localhost:3000'];

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow requests with no origin (e.g. server-to-server, curl, mobile tools)
      if (!origin) return callback(null, true);

      const normalizedOrigin = origin.replace(/\/$/, '');

      if (configuredOrigins.includes('*') || configuredOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      // Allow local/private network IPs only in development
      if (!isProd) {
        if (
          /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|100\.\d+\.\d+\.\d+)(:\d+)?$/.test(
            normalizedOrigin,
          )
        ) {
          return callback(null, true);
        }
      }

      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
  });

  const port = process.env.PORT ?? 4000;
  await app.listen(port, '0.0.0.0');
  logger.log(`Backend is running on: http://0.0.0.0:${port}/api`);
}
bootstrap();
