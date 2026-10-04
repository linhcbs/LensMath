/**
 * test-helpers.ts
 * Shared utilities for all E2E test suites.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { EmailService } from '../src/auth/email.service';
import { CloudinaryService } from '../src/cloudinary/cloudinary.service';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';

// ─── Test Constants ──────────────────────────────────────────────────────────

export const TEST_JWT_SECRET = 'test-secret-key-for-e2e-tests';
export const TEST_JWT_REFRESH_SECRET = 'test-refresh-secret-key-for-e2e-tests';

// Disable external reCAPTCHA verification during automated tests
process.env.RECAPTCHA_SECRET_KEY = '';
process.env.JWT_SECRET = TEST_JWT_SECRET;
process.env.JWT_REFRESH_SECRET = TEST_JWT_REFRESH_SECRET;

// ─── Fake Data ───────────────────────────────────────────────────────────────

export const MEMBER_USER = {
  id: 'a1b2c3d4-e5f6-4890-a1cd-ef1234567890',
  username: 'testmember',
  email: 'member@test.com',
  role: 'MEMBER',
  passwordHash: '$2b$10$HASHED_PLACEHOLDER',
  avatarUrl: null,
  displayName: 'Test Member',
  bio: null,
  creditPoints: 0,
  isEmailVerified: true,
  isBanned: false,
  bannedUntil: null,
  banReason: null,
  refreshToken: null,
  verificationToken: null,
  resetPasswordToken: null,
  resetPasswordExpires: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const ADMIN_USER = {
  ...MEMBER_USER,
  id: 'b2c3d4e5-f6a7-4901-8cde-f12345678901',
  username: 'testadmin',
  email: 'admin@test.com',
  role: 'ADMIN',
  displayName: 'Test Admin',
};

export const SAMPLE_POST = {
  id: 'c3d4e5f6-a7b8-4012-8def-123456789012',
  title: 'Test Post ve Toan hoc',
  slug: 'test-post-ve-toan-hoc-abc12',
  content: 'Noi dung bai viet test',
  coverImageUrl: null,
  mediaUrls: [],
  status: 'PUBLISHED',
  locale: 'vi',
  viewCount: 42,
  authorId: 'a1b2c3d4-e5f6-4890-a1cd-ef1234567890',
  author: {
    id: 'a1b2c3d4-e5f6-4890-a1cd-ef1234567890',
    username: 'testmember',
    avatarUrl: null,
    role: 'MEMBER',
  },
  tags: [{ name: 'calculus' }],
  _count: { comments: 3 },
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const SAMPLE_COMMENT = {
  id: 'd4e5f6a7-b8c9-4123-8efa-234567890123',
  content: 'Binh luan test',
  postId: 'c3d4e5f6-a7b8-4012-8def-123456789012',
  parentCommentId: null,
  authorId: 'a1b2c3d4-e5f6-4890-a1cd-ef1234567890',
  author: {
    id: 'a1b2c3d4-e5f6-4890-a1cd-ef1234567890',
    username: 'testmember',
    displayName: 'Test Member',
    avatarUrl: null,
    creditPoints: 0,
  },
  votes: [],
  upvotes: 0,
  downvotes: 0,
  myVote: null,
  replies: [],
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const SAMPLE_NOTIFICATION = {
  id: 'e5f6a7b8-c9d0-4234-8fab-345678901234',
  userId: 'a1b2c3d4-e5f6-4890-a1cd-ef1234567890',
  type: 'NEW_ANSWER',
  title: 'Thong bao moi',
  message: 'Ban co thong bao moi',
  isRead: false,
  senderId: 'b2c3d4e5-f6a7-4901-8cde-f12345678901',
  entityId: null,
  entityType: null,
  sender: {
    id: 'b2c3d4e5-f6a7-4901-8cde-f12345678901',
    username: 'testadmin',
    displayName: 'Test Admin',
    avatarUrl: null,
  },
  createdAt: new Date('2024-01-01'),
};

export const SAMPLE_REPORT = {
  id: 'f6a7b8c9-d0e1-4345-8abc-456789012345',
  reason: 'Spam',
  details: 'Bai viet spam',
  status: 'PENDING',
  reporterId: 'a1b2c3d4-e5f6-4890-a1cd-ef1234567890',
  postId: 'c3d4e5f6-a7b8-4012-8def-123456789012',
  commentId: null,
  questionId: null,
  answerId: null,
  createdAt: new Date('2024-01-01'),
};

// ─── Mock PrismaService ───────────────────────────────────────────────────────

export function createMockPrismaService() {
  return {
    client: {
      $queryRaw: jest.fn().mockResolvedValue([{ '1': 1 }]),
      user: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
      },
      post: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
      },
      comment: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      vote: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        upsert: jest.fn(),
      },
      report: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
        groupBy: jest.fn().mockResolvedValue([]),
      },
      notification: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        createMany: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        count: jest.fn().mockResolvedValue(0),
      },
      badge: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      userBadge: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        findFirst: jest.fn(),
      },
      tag: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      $transaction: jest.fn((fn: any) =>
        typeof fn === 'function' ? fn({}) : Promise.resolve(fn),
      ),
    },
    onModuleInit: jest.fn().mockResolvedValue(undefined),
    onModuleDestroy: jest.fn().mockResolvedValue(undefined),
  };
}

// ─── Mock EmailService ────────────────────────────────────────────────────────

export function createMockEmailService() {
  return {
    sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
    sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
    sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
    sendPasswordChangedEmail: jest.fn().mockResolvedValue(undefined),
  };
}

// ─── Mock CloudinaryService ───────────────────────────────────────────────────

export function createMockCloudinaryService() {
  return {
    uploadFile: jest
      .fn()
      .mockResolvedValue('https://res.cloudinary.com/test/image/upload/test.jpg'),
  };
}

// ─── Mock RedisClient ────────────────────────────────────────────────────────

export function createMockRedisClient() {
  return {
    status: 'ready',
    set: jest.fn().mockResolvedValue('OK'),
    get: jest.fn().mockResolvedValue(null),
    del: jest.fn().mockResolvedValue(1),
    eval: jest.fn().mockResolvedValue([1, 60000]),
    on: jest.fn().mockReturnThis(),
    quit: jest.fn().mockResolvedValue('OK'),
    disconnect: jest.fn(),
  };
}

// ─── App Builder ─────────────────────────────────────────────────────────────

export interface BuildAppResult {
  app: INestApplication;
  prisma: ReturnType<typeof createMockPrismaService>;
  emailService: ReturnType<typeof createMockEmailService>;
  cloudinaryService: ReturnType<typeof createMockCloudinaryService>;
  jwtService: JwtService;
}

/**
 * Bootstrap a full NestJS application with overridden services for E2E testing.
 * Mirrors main.ts (global prefix /api, ValidationPipe, CORS).
 */
export async function buildApp(): Promise<BuildAppResult> {
  const prisma = createMockPrismaService();
  const emailService = createMockEmailService();
  const cloudinaryService = createMockCloudinaryService();
  const redisClient = createMockRedisClient();

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .overrideProvider(EmailService)
    .useValue(emailService)
    .overrideProvider(CloudinaryService)
    .useValue(cloudinaryService)
    .overrideProvider('REDIS_CLIENT')
    .useValue(redisClient)
    .overrideProvider(APP_GUARD)
    .useValue({ canActivate: () => true })
    .overrideGuard(ThrottlerGuard)
    .useValue({ canActivate: () => true })
    .compile();

  const app = moduleFixture.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  app.enableCors({ origin: 'http://localhost:3000', credentials: true });
  await app.init();

  const jwtService = moduleFixture.get<JwtService>(JwtService);

  return { app, prisma, emailService, cloudinaryService, jwtService };
}

// ─── Token Generators ─────────────────────────────────────────────────────────

/**
 * Generate a JWT access token for a test user using the app's JwtService.
 * The secret must match what ConfigService provides (from .env / test env).
 */
export function generateAccessToken(
  jwtService: JwtService,
  user: { id: string; email: string; role: string },
): string {
  return jwtService.sign(
    { sub: user.id, email: user.email, role: user.role },
    { secret: process.env.JWT_SECRET || TEST_JWT_SECRET, expiresIn: 900 },
  );
}

/**
 * Generate a JWT refresh token for a test user.
 */
export function generateRefreshToken(
  jwtService: JwtService,
  user: { id: string; email: string; role: string },
): string {
  return jwtService.sign(
    { sub: user.id, email: user.email, role: user.role },
    {
      secret: process.env.JWT_REFRESH_SECRET || TEST_JWT_REFRESH_SECRET,
      expiresIn: 604800,
    },
  );
}
