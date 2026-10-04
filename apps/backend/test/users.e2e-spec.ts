/**
 * users.e2e-spec.ts
 * E2E tests for UsersController: leaderboard, public profile, update me, change password.
 */
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import {
  buildApp,
  createMockPrismaService,
  generateAccessToken,
  MEMBER_USER,
  ADMIN_USER,
} from './test-helpers';

describe('UsersController (e2e)', () => {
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
        if (where?.username) return Promise.resolve(null); // handled per-test
        return Promise.resolve(null);
      });
  });

  // ─── Leaderboard ───────────────────────────────────────────────────────────

  describe('GET /api/users/leaderboard', () => {
    it('should return leaderboard without authentication', async () => {
      prisma.client.user.findMany.mockResolvedValue([
        { ...MEMBER_USER, creditPoints: 100 },
        { ...ADMIN_USER, creditPoints: 50 },
      ]);

      const res = await request(app.getHttpServer())
        .get('/api/users/leaderboard')
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should return empty array when no users with credit points', async () => {
      prisma.client.user.findMany.mockResolvedValue([]);

      const res = await request(app.getHttpServer())
        .get('/api/users/leaderboard')
        .expect(200);

      expect(res.body).toEqual([]);
    });
  });

  // ─── Public Profile ────────────────────────────────────────────────────────

  describe('GET /api/users/:username', () => {
    it('should return public user profile', async () => {
      const publicProfile = {
        id: MEMBER_USER.id,
        username: MEMBER_USER.username,
        displayName: MEMBER_USER.displayName,
        avatarUrl: MEMBER_USER.avatarUrl,
        bio: MEMBER_USER.bio,
        creditPoints: MEMBER_USER.creditPoints,
        role: MEMBER_USER.role,
        createdAt: MEMBER_USER.createdAt,
        isEmailVerified: MEMBER_USER.isEmailVerified,
        badges: [],
        posts: [],
        questions: [],
        answers: [],
      };
      prisma.client.user.findUnique.mockResolvedValue(publicProfile);

      const res = await request(app.getHttpServer())
        .get(`/api/users/${MEMBER_USER.username}`)
        .expect(200);

      expect(res.body).toMatchObject({
        id: MEMBER_USER.id,
        username: MEMBER_USER.username,
      });
      expect(res.body).toHaveProperty('badges');
      expect(res.body).toHaveProperty('posts');
    });

    it('should return 404 when user does not exist', async () => {
      prisma.client.user.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .get('/api/users/nonexistent-user')
        .expect(404);
    });

    it('should NOT expose passwordHash in public profile', async () => {
      const publicProfile = {
        id: MEMBER_USER.id,
        username: MEMBER_USER.username,
        displayName: MEMBER_USER.displayName,
        avatarUrl: MEMBER_USER.avatarUrl,
        bio: MEMBER_USER.bio,
        creditPoints: MEMBER_USER.creditPoints,
        role: MEMBER_USER.role,
        createdAt: MEMBER_USER.createdAt,
        isEmailVerified: MEMBER_USER.isEmailVerified,
        badges: [],
        posts: [],
        questions: [],
        answers: [],
      };
      prisma.client.user.findUnique.mockResolvedValue(publicProfile);

      const res = await request(app.getHttpServer())
        .get(`/api/users/${MEMBER_USER.username}`)
        .expect(200);

      expect(res.body).not.toHaveProperty('passwordHash');
      expect(res.body).not.toHaveProperty('refreshToken');
    });

    it('should include displayName in profile response', async () => {
      prisma.client.user.findUnique.mockResolvedValue({
        ...MEMBER_USER,
        displayName: 'My Display Name',
        badges: [],
        posts: [],
        questions: [],
        answers: [],
      });

      const res = await request(app.getHttpServer())
        .get(`/api/users/${MEMBER_USER.username}`)
        .expect(200);

      expect(res.body).toHaveProperty('displayName', 'My Display Name');
    });
  });

  // ─── Update Profile (me) ───────────────────────────────────────────────────

  describe('PATCH /api/users/me', () => {
    it('should update displayName and bio successfully', async () => {
      prisma.client.user.update.mockResolvedValue({
        ...MEMBER_USER,
        displayName: 'New Display Name',
        bio: 'Toi la nguoi yeu toan hoc',
      });

      const res = await request(app.getHttpServer())
        .patch('/api/users/me')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ displayName: 'New Display Name', bio: 'Toi la nguoi yeu toan hoc' })
        .expect(200);

      expect(res.body).toHaveProperty('displayName', 'New Display Name');
      expect(res.body).toHaveProperty('bio', 'Toi la nguoi yeu toan hoc');
    });

    it('should update only displayName (partial update)', async () => {
      prisma.client.user.update.mockResolvedValue({
        ...MEMBER_USER,
        displayName: 'Only Name Updated',
      });

      const res = await request(app.getHttpServer())
        .patch('/api/users/me')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ displayName: 'Only Name Updated' })
        .expect(200);

      expect(res.body).toHaveProperty('displayName', 'Only Name Updated');
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .patch('/api/users/me')
        .send({ displayName: 'Test' })
        .expect(401);
    });
  });

  // ─── Change Password ───────────────────────────────────────────────────────

  describe('PATCH /api/users/me/password', () => {
    it('should change password successfully', async () => {
      const currentPasswordHash = await bcrypt.hash('currentPassword', 10);
      prisma.client.user.findUnique.mockResolvedValue({
        ...MEMBER_USER,
        passwordHash: currentPasswordHash,
      });
      prisma.client.user.update.mockResolvedValue(MEMBER_USER);

      const res = await request(app.getHttpServer())
        .patch('/api/users/me/password')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ currentPassword: 'currentPassword', newPassword: 'newPassword123' })
        .expect(200);

      expect(res.body).toHaveProperty('message');
    });

    it('should return 400 when current password is incorrect', async () => {
      const currentPasswordHash = await bcrypt.hash('correctPassword', 10);
      prisma.client.user.findUnique.mockResolvedValue({
        ...MEMBER_USER,
        passwordHash: currentPasswordHash,
      });

      await request(app.getHttpServer())
        .patch('/api/users/me/password')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ currentPassword: 'wrongPassword', newPassword: 'newPassword123' })
        .expect(400);
    });

    it('should return 400 when new password is too short (< 6 chars)', async () => {
      const currentPasswordHash = await bcrypt.hash('currentPassword', 10);
      prisma.client.user.findUnique.mockResolvedValue({
        ...MEMBER_USER,
        passwordHash: currentPasswordHash,
      });

      await request(app.getHttpServer())
        .patch('/api/users/me/password')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ currentPassword: 'currentPassword', newPassword: '123' })
        .expect(400);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .patch('/api/users/me/password')
        .send({ currentPassword: 'old', newPassword: 'newpassword' })
        .expect(401);
    });
  });
});
