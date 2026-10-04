/**
 * posts.e2e-spec.ts
 * E2E tests for PostsController: CRUD, filtering, search, pagination, view count.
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
} from './test-helpers';

describe('PostsController (e2e)', () => {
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
    // JwtStrategy.validate() calls usersService.findOne -> need user to be found
    // Individual tests can override this for specific scenarios
    prisma.client.user.findUnique
      .mockImplementation(({ where }: any) => {
        if (where?.id === MEMBER_USER.id) return Promise.resolve(MEMBER_USER);
        if (where?.id === ADMIN_USER.id) return Promise.resolve(ADMIN_USER);
        return Promise.resolve(null);
      });
  });

  // ─── List Posts ────────────────────────────────────────────────────────────

  describe('GET /api/posts', () => {
    it('should return paginated posts without authentication', async () => {
      prisma.client.post.findMany.mockResolvedValue([SAMPLE_POST]);
      prisma.client.post.count.mockResolvedValue(1);

      const res = await request(app.getHttpServer()).get('/api/posts').expect(200);

      expect(res.body).toHaveProperty('posts');
      expect(res.body).toHaveProperty('meta');
      expect(res.body.meta).toMatchObject({ total: 1, page: 1, limit: 10 });
    });

    it('should support search query param', async () => {
      prisma.client.post.findMany.mockResolvedValue([SAMPLE_POST]);
      prisma.client.post.count.mockResolvedValue(1);

      const res = await request(app.getHttpServer())
        .get('/api/posts')
        .query({ search: 'toan hoc' })
        .expect(200);

      expect(res.body).toHaveProperty('posts');
    });

    it('should support tag filter', async () => {
      prisma.client.post.findMany.mockResolvedValue([SAMPLE_POST]);
      prisma.client.post.count.mockResolvedValue(1);

      const res = await request(app.getHttpServer())
        .get('/api/posts')
        .query({ tag: 'calculus' })
        .expect(200);

      expect(res.body).toHaveProperty('posts');
    });

    it('should support multi-tag filter (comma-separated)', async () => {
      prisma.client.post.findMany.mockResolvedValue([SAMPLE_POST]);
      prisma.client.post.count.mockResolvedValue(1);

      const res = await request(app.getHttpServer())
        .get('/api/posts')
        .query({ tags: 'calculus,geometry' })
        .expect(200);

      expect(res.body).toHaveProperty('posts');
    });

    it('should support pagination params (page, limit)', async () => {
      prisma.client.post.findMany.mockResolvedValue([]);
      prisma.client.post.count.mockResolvedValue(0);

      const res = await request(app.getHttpServer())
        .get('/api/posts')
        .query({ page: 2, limit: 5 })
        .expect(200);

      expect(res.body.meta).toMatchObject({ page: 2, limit: 5 });
    });

    it('should support sortBy views', async () => {
      prisma.client.post.findMany.mockResolvedValue([SAMPLE_POST]);
      prisma.client.post.count.mockResolvedValue(1);

      const res = await request(app.getHttpServer())
        .get('/api/posts')
        .query({ sortBy: 'views' })
        .expect(200);

      expect(res.body).toHaveProperty('posts');
    });

    it('should filter by authorId', async () => {
      prisma.client.post.findMany.mockResolvedValue([SAMPLE_POST]);
      prisma.client.post.count.mockResolvedValue(1);

      const res = await request(app.getHttpServer())
        .get('/api/posts')
        .query({ authorId: MEMBER_USER.id })
        .expect(200);

      expect(res.body).toHaveProperty('posts');
    });
  });

  // ─── Get One Post ──────────────────────────────────────────────────────────

  describe('GET /api/posts/:idOrSlug', () => {
    it('should return post by ID', async () => {
      // findOne uses post.findFirst with { id } when input is valid UUID
      prisma.client.post.findFirst.mockResolvedValue(SAMPLE_POST);

      const res = await request(app.getHttpServer())
        .get(`/api/posts/${SAMPLE_POST.id}`)
        .expect(200);

      expect(res.body).toMatchObject({ id: SAMPLE_POST.id, title: SAMPLE_POST.title });
    });

    it('should return post by slug', async () => {
      // findOne uses post.findFirst with { slug } when input is not UUID
      prisma.client.post.findFirst.mockResolvedValue(SAMPLE_POST);

      const res = await request(app.getHttpServer())
        .get(`/api/posts/${SAMPLE_POST.slug}`)
        .expect(200);

      expect(res.body).toMatchObject({ slug: SAMPLE_POST.slug });
    });

    it('should return 404 when post does not exist', async () => {
      prisma.client.post.findFirst.mockResolvedValue(null);

      await request(app.getHttpServer()).get('/api/posts/00000000-0000-0000-0000-000000000000').expect(404);
    });
  });

  // ─── Create Post ───────────────────────────────────────────────────────────

  describe('POST /api/posts', () => {
    it('should create a post successfully', async () => {
      prisma.client.post.create.mockResolvedValue(SAMPLE_POST);
      prisma.client.notification.createMany.mockResolvedValue({ count: 0 });

      const res = await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          title: 'Test Post ve Toan hoc',
          content: 'Noi dung bai viet',
          status: 'DRAFT',
          tags: ['calculus'],
        })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('slug');
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/posts')
        .send({ title: 'Test', content: 'Content', status: 'DRAFT' })
        .expect(401);
    });

    it('should return 400 when mediaUrls exceeds 6 items', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          title: 'Test',
          content: 'Content',
          status: 'DRAFT',
          mediaUrls: ['url1', 'url2', 'url3', 'url4', 'url5', 'url6', 'url7'],
        })
        .expect(400);

      const msg = Array.isArray(res.body.message) ? res.body.message.join(' ') : res.body.message;
      expect(msg).toMatch(/6/);
    });

    it('should return 400 when required fields are missing', () => {
      return request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ content: 'No title' })
        .expect(400);
    });
  });

  // ─── Update Post ───────────────────────────────────────────────────────────

  describe('PATCH /api/posts/:id', () => {
    it('should update post when author is requesting', async () => {
      prisma.client.post.findUnique.mockResolvedValue(SAMPLE_POST);
      prisma.client.post.update.mockResolvedValue({ ...SAMPLE_POST, title: 'Updated Title' });

      const res = await request(app.getHttpServer())
        .patch(`/api/posts/${SAMPLE_POST.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ title: 'Updated Title' })
        .expect(200);

      expect(res.body).toHaveProperty('title', 'Updated Title');
    });

    it('should allow admin to update any post', async () => {
      prisma.client.post.findUnique.mockResolvedValue(SAMPLE_POST);
      prisma.client.post.update.mockResolvedValue({ ...SAMPLE_POST, title: 'Admin Updated' });

      const res = await request(app.getHttpServer())
        .patch(`/api/posts/${SAMPLE_POST.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Admin Updated' })
        .expect(200);

      expect(res.body).toHaveProperty('title', 'Admin Updated');
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .patch(`/api/posts/${SAMPLE_POST.id}`)
        .send({ title: 'Updated' })
        .expect(401);
    });

    it('should return 403 when non-author tries to update', async () => {
      // Post belongs to another user
      const otherUserPost = { ...SAMPLE_POST, authorId: 'other-user-id' };
      prisma.client.post.findUnique.mockResolvedValue(otherUserPost);

      await request(app.getHttpServer())
        .patch(`/api/posts/${SAMPLE_POST.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ title: 'Hacked Title' })
        .expect(403);
    });
  });

  // ─── Delete Post ───────────────────────────────────────────────────────────

  describe('DELETE /api/posts/:id', () => {
    it('should delete post when author is requesting', async () => {
      prisma.client.post.findUnique.mockResolvedValue(SAMPLE_POST);
      prisma.client.post.delete.mockResolvedValue(SAMPLE_POST);

      await request(app.getHttpServer())
        .delete(`/api/posts/${SAMPLE_POST.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);
    });

    it('should allow admin to delete any post', async () => {
      const otherUserPost = { ...SAMPLE_POST, authorId: 'other-user-id' };
      prisma.client.post.findUnique.mockResolvedValue(otherUserPost);
      prisma.client.post.delete.mockResolvedValue(otherUserPost);

      await request(app.getHttpServer())
        .delete(`/api/posts/${SAMPLE_POST.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .delete(`/api/posts/${SAMPLE_POST.id}`)
        .expect(401);
    });

    it('should return 403 when non-author tries to delete', async () => {
      const otherUserPost = { ...SAMPLE_POST, authorId: 'other-user-id' };
      prisma.client.post.findUnique.mockResolvedValue(otherUserPost);

      await request(app.getHttpServer())
        .delete(`/api/posts/${SAMPLE_POST.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(403);
    });

    it('should return 404 when post does not exist', async () => {
      prisma.client.post.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .delete('/api/posts/nonexistent-id')
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(404);
    });
  });

  // ─── Register View ─────────────────────────────────────────────────────────

  describe('POST /api/posts/:id/view', () => {
    it('should register view count (no auth required)', async () => {
      prisma.client.post.findUnique.mockResolvedValue(SAMPLE_POST);
      prisma.client.post.update.mockResolvedValue({ ...SAMPLE_POST, viewCount: 43 });

      const res = await request(app.getHttpServer())
        .post(`/api/posts/${SAMPLE_POST.id}/view`)
        .expect(201);

      // Returns updated post or message
      expect(res.status).toBe(201);
    });

    it('should register view with authenticated user', async () => {
      prisma.client.post.findUnique.mockResolvedValue(SAMPLE_POST);
      prisma.client.post.update.mockResolvedValue({ ...SAMPLE_POST, viewCount: 43 });

      await request(app.getHttpServer())
        .post(`/api/posts/${SAMPLE_POST.id}/view`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(201);
    });
  });
});
