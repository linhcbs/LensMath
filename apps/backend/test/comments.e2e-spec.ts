/**
 * comments.e2e-spec.ts
 * E2E tests for CommentsController: list, create, delete, vote.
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
  SAMPLE_COMMENT,
} from './test-helpers';

describe('CommentsController (e2e)', () => {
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

  // ─── List Comments ─────────────────────────────────────────────────────────

  describe('GET /api/comments', () => {
    it('should return threaded comments for a post without auth', async () => {
      prisma.client.comment.findMany.mockResolvedValue([
        { ...SAMPLE_COMMENT, parentCommentId: null },
        {
          ...SAMPLE_COMMENT,
          id: 'comment-002',
          content: 'Reply comment',
          parentCommentId: SAMPLE_COMMENT.id,
        },
      ]);

      const res = await request(app.getHttpServer())
        .get('/api/comments')
        .query({ postId: SAMPLE_POST.id })
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should return comments with myVote when authenticated', async () => {
      prisma.client.comment.findMany.mockResolvedValue([
        {
          ...SAMPLE_COMMENT,
          votes: [{ userId: MEMBER_USER.id, value: 1 }],
        },
      ]);

      const res = await request(app.getHttpServer())
        .get('/api/comments')
        .set('Authorization', `Bearer ${memberToken}`)
        .query({ postId: SAMPLE_POST.id })
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0]).toHaveProperty('myVote');
    });

    it('should return empty array when post has no comments', async () => {
      prisma.client.comment.findMany.mockResolvedValue([]);

      const res = await request(app.getHttpServer())
        .get('/api/comments')
        .query({ postId: 'empty-post-id' })
        .expect(200);

      expect(res.body).toEqual([]);
    });
  });

  // ─── Create Comment ────────────────────────────────────────────────────────

  describe('POST /api/comments', () => {
    it('should create a root comment successfully', async () => {
      prisma.client.post.findUnique.mockResolvedValue(SAMPLE_POST);
      prisma.client.comment.create.mockResolvedValue(SAMPLE_COMMENT);
      prisma.client.notification.create.mockResolvedValue({});

      const res = await request(app.getHttpServer())
        .post('/api/comments')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ content: 'Binh luan moi', postId: SAMPLE_POST.id })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('content');
    });

    it('should create a reply comment with parentCommentId', async () => {
      prisma.client.post.findUnique.mockResolvedValue(SAMPLE_POST);
      prisma.client.comment.findUnique.mockResolvedValue(SAMPLE_COMMENT);
      prisma.client.comment.create.mockResolvedValue({
        ...SAMPLE_COMMENT,
        id: 'comment-reply-001',
        parentCommentId: SAMPLE_COMMENT.id,
        content: 'Day la reply',
      });
      prisma.client.notification.create.mockResolvedValue({});

      const res = await request(app.getHttpServer())
        .post('/api/comments')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          content: 'Day la reply',
          postId: SAMPLE_POST.id,
          parentCommentId: SAMPLE_COMMENT.id,
        })
        .expect(201);

      expect(res.body).toHaveProperty('id');
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/comments')
        .send({ content: 'Binh luan', postId: SAMPLE_POST.id })
        .expect(401);
    });

    it('should return 400 when content is missing', () => {
      return request(app.getHttpServer())
        .post('/api/comments')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ postId: SAMPLE_POST.id })
        .expect(400);
    });

    it('should return 400 when postId is missing', () => {
      return request(app.getHttpServer())
        .post('/api/comments')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ content: 'Binh luan khong co postId' })
        .expect(400);
    });
  });

  // ─── Delete Comment ────────────────────────────────────────────────────────

  describe('DELETE /api/comments/:id', () => {
    it('should allow author to delete their comment', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({
        ...SAMPLE_COMMENT,
        authorId: MEMBER_USER.id,
      });
      prisma.client.comment.delete.mockResolvedValue(SAMPLE_COMMENT);

      await request(app.getHttpServer())
        .delete(`/api/comments/${SAMPLE_COMMENT.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);
    });

    it('should allow admin to delete any comment', async () => {
      const otherUserComment = { ...SAMPLE_COMMENT, authorId: 'other-user-id' };
      prisma.client.comment.findUnique.mockResolvedValue(otherUserComment);
      prisma.client.comment.delete.mockResolvedValue(otherUserComment);

      await request(app.getHttpServer())
        .delete(`/api/comments/${SAMPLE_COMMENT.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .delete(`/api/comments/${SAMPLE_COMMENT.id}`)
        .expect(401);
    });

    it('should return 403 when non-author tries to delete', async () => {
      const otherUserComment = { ...SAMPLE_COMMENT, authorId: 'other-user-id' };
      prisma.client.comment.findUnique.mockResolvedValue(otherUserComment);

      await request(app.getHttpServer())
        .delete(`/api/comments/${SAMPLE_COMMENT.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(403);
    });

    it('should return 404 when comment does not exist', async () => {
      prisma.client.comment.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .delete('/api/comments/nonexistent-id')
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(404);
    });
  });

  // ─── Vote Comment ──────────────────────────────────────────────────────────

  describe('POST /api/comments/:id/vote', () => {
    it('should upvote a comment (+1)', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({
        ...SAMPLE_COMMENT,
        author: { id: 'different-author', creditPoints: 0 },
        authorId: 'different-author',
      });
      prisma.client.vote.findUnique.mockResolvedValue(null);
      prisma.client.vote.create.mockResolvedValue({ id: 'vote-001', value: 1 });
      prisma.client.user.update.mockResolvedValue({ ...MEMBER_USER, creditPoints: 10 });
      prisma.client.badge.findMany.mockResolvedValue([]);
      prisma.client.userBadge.findMany.mockResolvedValue([]);

      await request(app.getHttpServer())
        .post(`/api/comments/${SAMPLE_COMMENT.id}/vote`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ value: 1 })
        .expect(201);
    });

    it('should downvote a comment (-1)', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({
        ...SAMPLE_COMMENT,
        authorId: 'different-author',
      });
      prisma.client.vote.findUnique.mockResolvedValue(null);
      prisma.client.vote.create.mockResolvedValue({ id: 'vote-002', value: -1 });
      prisma.client.user.update.mockResolvedValue({ ...MEMBER_USER, creditPoints: -2 });
      prisma.client.badge.findMany.mockResolvedValue([]);
      prisma.client.userBadge.findMany.mockResolvedValue([]);

      await request(app.getHttpServer())
        .post(`/api/comments/${SAMPLE_COMMENT.id}/vote`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ value: -1 })
        .expect(201);
    });

    it('should toggle vote off when voting same direction again', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({
        ...SAMPLE_COMMENT,
        authorId: 'different-author',
      });
      // Existing vote with same value → should delete (toggle off)
      prisma.client.vote.findUnique.mockResolvedValue({
        id: 'vote-001',
        value: 1,
        userId: MEMBER_USER.id,
        commentId: SAMPLE_COMMENT.id,
      });
      prisma.client.vote.delete.mockResolvedValue({ id: 'vote-001', value: 1 });
      prisma.client.user.update.mockResolvedValue({ ...MEMBER_USER, creditPoints: 0 });
      prisma.client.badge.findMany.mockResolvedValue([]);
      prisma.client.userBadge.findMany.mockResolvedValue([]);

      await request(app.getHttpServer())
        .post(`/api/comments/${SAMPLE_COMMENT.id}/vote`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ value: 1 })
        .expect(201);
    });

    it('should return 401 without authentication', () => {
      return request(app.getHttpServer())
        .post(`/api/comments/${SAMPLE_COMMENT.id}/vote`)
        .send({ value: 1 })
        .expect(401);
    });

    it('should return 400 with invalid vote value', () => {
      return request(app.getHttpServer())
        .post(`/api/comments/${SAMPLE_COMMENT.id}/vote`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ value: 'invalid' })
        .expect(400);
    });
  });
});
