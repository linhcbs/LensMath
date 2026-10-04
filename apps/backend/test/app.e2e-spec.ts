/**
 * app.e2e-spec.ts
 * E2E tests for AppController: health check and base routes.
 */
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildApp, createMockPrismaService } from './test-helpers';

describe('AppController (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createMockPrismaService>;

  beforeAll(async () => {
    ({ app, prisma } = await buildApp());
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api', () => {
    it('should return welcome message', () => {
      return request(app.getHttpServer())
        .get('/api')
        .expect(200)
        .expect('Welcome to LensMath API!');
    });
  });

  describe('GET /api/health', () => {
    it('should return health status ok when DB is reachable', async () => {
      prisma.client.$queryRaw.mockResolvedValue([{ '1': 1 }]);
      const res = await request(app.getHttpServer()).get('/api/health').expect(200);
      expect(res.body.status).toMatch(/ok/i);
    });

    it('should return health status error when DB fails', async () => {
      prisma.client.$queryRaw.mockRejectedValueOnce(new Error('DB connection failed'));
      const res = await request(app.getHttpServer()).get('/api/health').expect(200);
      expect(res.body.status).toMatch(/error/i);
    });
  });

  describe('GET /api/public-content', () => {
    it('should be accessible without authentication', async () => {
      const res = await request(app.getHttpServer()).get('/api/public-content').expect(200);
      expect(res.body).toHaveProperty('access');
    });
  });

  describe('GET /api/member-content', () => {
    it('should return 401 without token', () => {
      return request(app.getHttpServer()).get('/api/member-content').expect(401);
    });
  });

  describe('GET /api/admin-content', () => {
    it('should return 401 without token', () => {
      return request(app.getHttpServer()).get('/api/admin-content').expect(401);
    });
  });
});
