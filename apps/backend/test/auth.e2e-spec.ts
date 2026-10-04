/**
 * auth.e2e-spec.ts
 * E2E tests for AuthController: register, login, profile, refresh, logout,
 * forgot-password, reset-password.
 */
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import {
  buildApp,
  createMockPrismaService,
  generateAccessToken,
  generateRefreshToken,
  MEMBER_USER,
  ADMIN_USER,
} from './test-helpers';

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createMockPrismaService>;
  let jwtService: JwtService;

  beforeAll(async () => {
    ({ app, prisma, jwtService } = await buildApp());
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

  // ─── Register ──────────────────────────────────────────────────────────────

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      // No existing user
      prisma.client.user.findUnique.mockResolvedValue(null);
      // User created
      prisma.client.user.create.mockResolvedValue({
        ...MEMBER_USER,
        id: 'new-user-id',
        username: 'newuser',
        email: 'newuser@test.com',
        isEmailVerified: false,
      });

      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ username: 'newuser', email: 'newuser@test.com', password: 'password123' })
        .expect(201);

      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('userId');
    });

    it('should return 400 when email already exists', async () => {
      // findOne by email returns existing user
      prisma.client.user.findUnique.mockResolvedValue(MEMBER_USER);

      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ username: 'anotheruser', email: 'member@test.com', password: 'password123' })
        .expect(400);

      expect(res.body.message).toContain('Email');
    });

    it('should return 400 when username already exists', async () => {
      // First call (email check) returns null, second (username check) returns user
      prisma.client.user.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(MEMBER_USER);

      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ username: 'testmember', email: 'unique@test.com', password: 'password123' })
        .expect(400);

      expect(res.body.message).toMatch(/username|ng.*i d.*ng|t.n.*d.*ng/i);
    });

    it('should return 400 when required fields are missing', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'test@test.com' })
        .expect(400);
    });

    it('should return 400 when password is too short (< 6 chars)', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ username: 'user', email: 'test@test.com', password: '123' })
        .expect(400);
    });

    it('should return 400 when email is invalid format', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ username: 'user', email: 'not-an-email', password: 'password123' })
        .expect(400);
    });
  });

  // ─── Login ─────────────────────────────────────────────────────────────────

  describe('POST /api/auth/login', () => {
    it('should login successfully and return tokens + user', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      prisma.client.user.findUnique.mockResolvedValue({
        ...MEMBER_USER,
        passwordHash,
      });
      prisma.client.user.update.mockResolvedValue(MEMBER_USER);

      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'member@test.com', password: 'password123' })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user).toMatchObject({
        id: MEMBER_USER.id,
        username: MEMBER_USER.username,
        email: MEMBER_USER.email,
      });
    });

    it('should return 401 when email does not exist', async () => {
      prisma.client.user.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'noone@test.com', password: 'password123' })
        .expect(401);
    });

    it('should return 401 when password is wrong', async () => {
      const passwordHash = await bcrypt.hash('correctpassword', 10);
      prisma.client.user.findUnique.mockResolvedValue({
        ...MEMBER_USER,
        passwordHash,
      });

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'member@test.com', password: 'wrongpassword' })
        .expect(401);
    });

    it('should return 400 when account is banned permanently', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      prisma.client.user.findUnique.mockResolvedValue({
        ...MEMBER_USER,
        passwordHash,
        isBanned: true,
        bannedUntil: null,
        banReason: 'Vi pham quy tac cong dong',
      });

      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'member@test.com', password: 'password123' })
        .expect(400);

      expect(res.body.message).toMatch(/kh.*a|banned/i);
    });

    it('should return 400 when missing required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'member@test.com' })
        .expect(400);
    });
  });

  // ─── Get Profile ───────────────────────────────────────────────────────────

  describe('GET /api/auth/profile', () => {
    it('should return user profile with valid token', async () => {
      prisma.client.user.findUnique.mockResolvedValue(MEMBER_USER);
      const token = generateAccessToken(jwtService, MEMBER_USER);

      const res = await request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body).toMatchObject({
        id: MEMBER_USER.id,
        username: MEMBER_USER.username,
        email: MEMBER_USER.email,
      });
    });

    it('should return 401 without token', () => {
      return request(app.getHttpServer()).get('/api/auth/profile').expect(401);
    });

    it('should return 401 with invalid token', () => {
      return request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalidtoken')
        .expect(401);
    });
  });

  // ─── Refresh Token ─────────────────────────────────────────────────────────

  describe('POST /api/auth/refresh', () => {
    it('should return new tokens with valid refresh token', async () => {
      const refreshToken = generateRefreshToken(jwtService, MEMBER_USER);
      prisma.client.user.findUnique.mockResolvedValue({
        ...MEMBER_USER,
        refreshToken,
      });
      prisma.client.user.update.mockResolvedValue(MEMBER_USER);

      const res = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
    });

    it('should return 401 with invalid refresh token', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalidtoken' })
        .expect(401);
    });

    it('should return 401 when refresh token does not match stored token', async () => {
      const refreshToken = generateRefreshToken(jwtService, MEMBER_USER);
      prisma.client.user.findUnique.mockResolvedValue({
        ...MEMBER_USER,
        refreshToken: 'different-stored-token',
      });

      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(401);
    });

    it('should return 400 when refreshToken field is missing', async () => {
      await request(app.getHttpServer()).post('/api/auth/refresh').send({}).expect(400);
    });
  });

  // ─── Logout ────────────────────────────────────────────────────────────────

  describe('POST /api/auth/logout', () => {
    it('should logout successfully with valid token', async () => {
      prisma.client.user.update.mockResolvedValue({ ...MEMBER_USER, refreshToken: null });
      const token = generateAccessToken(jwtService, MEMBER_USER);

      const res = await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body).toHaveProperty('message');
    });

    it('should return 401 without token', () => {
      return request(app.getHttpServer()).post('/api/auth/logout').expect(401);
    });
  });

  // ─── Forgot Password ───────────────────────────────────────────────────────

  describe('POST /api/auth/forgot-password', () => {
    it('should return generic message when email exists', async () => {
      prisma.client.user.findUnique.mockResolvedValue(MEMBER_USER);
      prisma.client.user.update.mockResolvedValue(MEMBER_USER);

      const res = await request(app.getHttpServer())
        .post('/api/auth/forgot-password')
        .send({ email: 'member@test.com' })
        .expect(200);

      expect(res.body).toHaveProperty('message');
    });

    it('should return same generic message when email does not exist (anti-enumeration)', async () => {
      prisma.client.user.findUnique.mockResolvedValue(null);

      const res = await request(app.getHttpServer())
        .post('/api/auth/forgot-password')
        .send({ email: 'nobody@test.com' })
        .expect(200);

      expect(res.body).toHaveProperty('message');
    });

    it('should return 400 when email format is invalid', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/forgot-password')
        .send({ email: 'not-email' })
        .expect(400);
    });
  });

  // ─── Reset Password ────────────────────────────────────────────────────────

  describe('POST /api/auth/reset-password', () => {
    it('should reset password successfully with valid token', async () => {
      prisma.client.user.findMany.mockResolvedValue([
        {
          ...MEMBER_USER,
          resetPasswordToken: 'valid-reset-token',
          resetPasswordExpires: new Date(Date.now() + 3600000),
        },
      ]);
      prisma.client.user.update.mockResolvedValue(MEMBER_USER);

      const res = await request(app.getHttpServer())
        .post('/api/auth/reset-password')
        .send({ token: 'valid-reset-token', newPassword: 'newpassword123' })
        .expect(200);

      expect(res.body).toHaveProperty('message');
    });

    it('should return 400 when token is invalid or expired', async () => {
      prisma.client.user.findMany.mockResolvedValue([]);

      await request(app.getHttpServer())
        .post('/api/auth/reset-password')
        .send({ token: 'invalid-token', newPassword: 'newpassword123' })
        .expect(400);
    });

    it('should return 400 when newPassword is too short', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/reset-password')
        .send({ token: 'some-token', newPassword: '123' })
        .expect(400);
    });

    it('should return 400 when required fields are missing', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/reset-password')
        .send({ token: 'some-token' })
        .expect(400);
    });
  });

  // ─── Verify Email ──────────────────────────────────────────────────────────

  describe('GET /api/auth/verify-email', () => {
    it('should verify email and return tokens', async () => {
      prisma.client.user.findMany.mockResolvedValue([
        { ...MEMBER_USER, verificationToken: 'valid-verify-token', isEmailVerified: false },
      ]);
      prisma.client.user.update.mockResolvedValue({ ...MEMBER_USER, isEmailVerified: true });

      const res = await request(app.getHttpServer())
        .get('/api/auth/verify-email')
        .query({ token: 'valid-verify-token' })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('message');
    });

    it('should return 400 when token is invalid', async () => {
      prisma.client.user.findMany.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get('/api/auth/verify-email')
        .query({ token: 'invalid-token' })
        .expect(400);
    });
  });

  // ─── Role-based access ─────────────────────────────────────────────────────

  describe('Role-based endpoints', () => {
    it('should allow MEMBER to access /api/member-content', async () => {
      // JwtStrategy.validate() calls usersService.findOne → must return a user
      prisma.client.user.findUnique.mockResolvedValue(MEMBER_USER);
      const token = generateAccessToken(jwtService, MEMBER_USER);
      await request(app.getHttpServer())
        .get('/api/member-content')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
    });

    it('should deny MEMBER access to /api/admin-content', async () => {
      prisma.client.user.findUnique.mockResolvedValue(MEMBER_USER);
      const token = generateAccessToken(jwtService, MEMBER_USER);
      await request(app.getHttpServer())
        .get('/api/admin-content')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
    });

    it('should allow ADMIN to access /api/admin-content', async () => {
      prisma.client.user.findUnique.mockResolvedValue(ADMIN_USER);
      const token = generateAccessToken(jwtService, ADMIN_USER);
      await request(app.getHttpServer())
        .get('/api/admin-content')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
    });
  });
});
