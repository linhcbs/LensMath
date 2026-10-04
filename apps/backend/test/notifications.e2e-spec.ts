/**
 * notifications.e2e-spec.ts
 * E2E tests for NotificationsController: list, mark one read, mark all read.
 */
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import {
  buildApp,
  createMockPrismaService,
  generateAccessToken,
  MEMBER_USER,
  SAMPLE_NOTIFICATION,
} from './test-helpers';

describe('NotificationsController (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createMockPrismaService>;
  let jwtService: JwtService;
  let memberToken: string;

  beforeAll(async () => {
    ({ app, prisma, jwtService } = await buildApp());
    memberToken = generateAccessToken(jwtService, MEMBER_USER);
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
        return Promise.resolve(null);
      });
  });

  // ─── Get My Notifications ──────────────────────────────────────────────────

  describe('GET /api/notifications', () => {
    it('should return notifications and unread count for authenticated user', async () => {
      prisma.client.notification.findMany.mockResolvedValue([SAMPLE_NOTIFICATION]);
      prisma.client.notification.count.mockResolvedValue(1);

      const res = await request(app.getHttpServer())
        .get('/api/notifications')
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('notifications');
      expect(res.body).toHaveProperty('unreadCount', 1);
      expect(Array.isArray(res.body.notifications)).toBe(true);
    });

    it('should return empty notifications list when none exist', async () => {
      prisma.client.notification.findMany.mockResolvedValue([]);
      prisma.client.notification.count.mockResolvedValue(0);

      const res = await request(app.getHttpServer())
        .get('/api/notifications')
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);

      expect(res.body.notifications).toEqual([]);
      expect(res.body.unreadCount).toBe(0);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer()).get('/api/notifications').expect(401);
    });

    it('should return 401 with invalid token', () => {
      return request(app.getHttpServer())
        .get('/api/notifications')
        .set('Authorization', 'Bearer invalidtoken')
        .expect(401);
    });
  });

  // ─── Mark Single Notification as Read ─────────────────────────────────────

  describe('PATCH /api/notifications/:id/read', () => {
    it('should mark a notification as read', async () => {
      prisma.client.notification.updateMany.mockResolvedValue({ count: 1 });

      const res = await request(app.getHttpServer())
        .patch(`/api/notifications/${SAMPLE_NOTIFICATION.id}/read`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);

      expect(res.body).toBeDefined();
      expect(prisma.client.notification.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: SAMPLE_NOTIFICATION.id,
            userId: MEMBER_USER.id,
          }),
          data: { isRead: true },
        }),
      );
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .patch(`/api/notifications/${SAMPLE_NOTIFICATION.id}/read`)
        .expect(401);
    });
  });

  // ─── Mark All Notifications as Read ───────────────────────────────────────

  describe('PATCH /api/notifications/read-all', () => {
    it('should mark all notifications as read', async () => {
      prisma.client.notification.updateMany.mockResolvedValue({ count: 3 });

      const res = await request(app.getHttpServer())
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);

      expect(res.body).toBeDefined();
      expect(prisma.client.notification.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: MEMBER_USER.id,
            isRead: false,
          }),
          data: { isRead: true },
        }),
      );
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer()).patch('/api/notifications/read-all').expect(401);
    });
  });
});
