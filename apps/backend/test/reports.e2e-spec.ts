/**
 * reports.e2e-spec.ts
 * E2E tests for ReportsController: create report, admin endpoints (grouped, top-users, resolve, penalty).
 */
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import {
  buildApp,
  createMockPrismaService,
  generateAccessToken,
  MEMBER_USER,
  ADMIN_USER,
  SAMPLE_POST,
  SAMPLE_REPORT,
} from './test-helpers';

describe('ReportsController (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createMockPrismaService>;
  let jwtService: JwtService;
  let memberToken: string;
  let adminToken: string;

  beforeAll(async () => {
    ({ app, prisma, jwtService } = await buildApp());
    memberToken = generateAccessToken(jwtService, MEMBER_USER);
    adminToken = generateAccessToken(jwtService, ADMIN_USER);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // JwtStrategy.validate() needs to find the user by JWT sub (id)
    prisma.client.user.findUnique
      .mockImplementation(({ where }: any) => {
        if (where?.id === MEMBER_USER.id) return Promise.resolve(MEMBER_USER);
        if (where?.id === ADMIN_USER.id) return Promise.resolve(ADMIN_USER);
        return Promise.resolve(null);
      });
  });

  // ─── Create Report ─────────────────────────────────────────────────────────

  describe('POST /api/reports', () => {
    it('should create a report for a post', async () => {
      prisma.client.report.findFirst.mockResolvedValue(null); // No existing report
      prisma.client.report.create.mockResolvedValue(SAMPLE_REPORT);
      prisma.client.report.count.mockResolvedValue(1);
      // Post author must differ from reporter (MEMBER_USER) to avoid self-report restriction
      prisma.client.post.findUnique.mockResolvedValue({ ...SAMPLE_POST, authorId: ADMIN_USER.id });

      const res = await request(app.getHttpServer())
        .post('/api/reports')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ reason: 'Spam', postId: SAMPLE_POST.id })
        .expect(201);

      expect(res.body).toHaveProperty('report');
      expect(res.body.report).toHaveProperty('id');
      expect(res.body.report).toHaveProperty('reason', 'Spam');
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/reports')
        .send({ reason: 'Spam', postId: SAMPLE_POST.id })
        .expect(401);
    });

    it('should return 400 when reason is missing', () => {
      return request(app.getHttpServer())
        .post('/api/reports')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ postId: SAMPLE_POST.id })
        .expect(400);
    });

    it('should return 400 when user tries to report the same entity twice', async () => {
      // Existing report found
      prisma.client.post.findUnique.mockResolvedValue({ ...SAMPLE_POST, authorId: ADMIN_USER.id });
      prisma.client.report.findFirst.mockResolvedValue(SAMPLE_REPORT);

      await request(app.getHttpServer())
        .post('/api/reports')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ reason: 'Spam again', postId: SAMPLE_POST.id })
        .expect(400);
    });
  });

  // ─── Get Grouped Reports (Admin) ───────────────────────────────────────────

  describe('GET /api/reports/grouped', () => {
    it('should return grouped reports for admin', async () => {
      prisma.client.report.findMany.mockResolvedValue([SAMPLE_REPORT]);

      const res = await request(app.getHttpServer())
        .get('/api/reports/grouped')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('groups');
    });

    it('should support status filter', async () => {
      prisma.client.report.findMany.mockResolvedValue([]);

      const res = await request(app.getHttpServer())
        .get('/api/reports/grouped')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ status: 'PENDING' })
        .expect(200);

      expect(res.body).toHaveProperty('groups');
    });

    it('should return 403 when non-admin tries to access', async () => {
      await request(app.getHttpServer())
        .get('/api/reports/grouped')
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer()).get('/api/reports/grouped').expect(401);
    });
  });

  // ─── Top Reported Users (Admin) ────────────────────────────────────────────

  describe('GET /api/reports/top-users', () => {
    it('should return top reported users for admin', async () => {
      prisma.client.report.findMany.mockResolvedValue([]);

      const res = await request(app.getHttpServer())
        .get('/api/reports/top-users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should return 403 for non-admin', async () => {
      await request(app.getHttpServer())
        .get('/api/reports/top-users')
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer()).get('/api/reports/top-users').expect(401);
    });
  });

  // ─── Resolve Reports (Admin) ───────────────────────────────────────────────

  describe('POST /api/reports/resolve', () => {
    it('should resolve reports (dismiss) as admin', async () => {
      prisma.client.report.findMany.mockResolvedValue([SAMPLE_REPORT]);
      prisma.client.report.updateMany.mockResolvedValue({ count: 1 });
      prisma.client.post.findUnique.mockResolvedValue(SAMPLE_POST);
      prisma.client.notification.create.mockResolvedValue({});

      const res = await request(app.getHttpServer())
        .post('/api/reports/resolve')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          targetType: 'post',
          targetId: SAMPLE_POST.id,
          decision: 'DISAGREE',
        })
        .expect(201);

      expect(res.body).toBeDefined();
    });

    it('should return 403 for non-admin', async () => {
      await request(app.getHttpServer())
        .post('/api/reports/resolve')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ targetType: 'post', targetId: SAMPLE_POST.id, decision: 'DISAGREE' })
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/reports/resolve')
        .send({ targetType: 'post', targetId: SAMPLE_POST.id, decision: 'DISAGREE' })
        .expect(401);
    });
  });

  // ─── User Penalty (Admin) ──────────────────────────────────────────────────

  describe('POST /api/reports/user-penalty', () => {
    it('should apply penalty to user as admin', async () => {
      prisma.client.user.update.mockResolvedValue({
        ...MEMBER_USER,
        isBanned: true,
        banReason: 'Vi pham',
      });
      prisma.client.notification.create.mockResolvedValue({});

      const res = await request(app.getHttpServer())
        .post('/api/reports/user-penalty')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userId: MEMBER_USER.id,
          action: 'BAN',
          banDuration: '1d',
          reason: 'Vi pham quy tac',
        })
        .expect(201);

      expect(res.body).toBeDefined();
    });

    it('should return 403 for non-admin', async () => {
      await request(app.getHttpServer())
        .post('/api/reports/user-penalty')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ userId: MEMBER_USER.id, action: 'BAN', banDuration: '1d' })
        .expect(403);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/reports/user-penalty')
        .send({ userId: MEMBER_USER.id, action: 'BAN' })
        .expect(401);
    });
  });
});

