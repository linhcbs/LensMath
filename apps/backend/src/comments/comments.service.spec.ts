import { Test, TestingModule } from '@nestjs/testing';
import { CommentsService } from './comments.service';
import { PrismaService } from '../prisma/prisma.service';
import { GamificationService } from '../users/gamification.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@lensmath/db';

describe('CommentsService', () => {
  let service: CommentsService;
  let prisma: any;
  let gamificationService: any;
  let notificationsService: any;

  beforeEach(async () => {
    prisma = {
      client: {
        comment: {
          findMany: jest.fn(),
          findUnique: jest.fn(),
          create: jest.fn(),
          delete: jest.fn(),
        },
        post: {
          findUnique: jest.fn(),
        },
        vote: {
          findUnique: jest.fn(),
          create: jest.fn(),
          update: jest.fn(),
          delete: jest.fn(),
        },
        user: {
          findUnique: jest.fn(),
        },
      },
    };

    gamificationService = {
      updateCreditPoints: jest.fn().mockResolvedValue(undefined),
    };

    notificationsService = {
      create: jest.fn().mockResolvedValue({}),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: PrismaService, useValue: prisma },
        { provide: GamificationService, useValue: gamificationService },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<CommentsService>(CommentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findByPost', () => {
    it('should build hierarchical comment tree with upvotes, downvotes, and myVote', async () => {
      const rawComments = [
        {
          id: 'c1',
          content: 'Root comment 1',
          parentCommentId: null,
          author: { id: 'u1', username: 'user1' },
          votes: [
            { userId: 'u1', value: 1 },
            { userId: 'u2', value: 1 },
            { userId: 'u3', value: -1 },
          ],
        },
        {
          id: 'c2',
          content: 'Reply to comment 1',
          parentCommentId: 'c1',
          author: { id: 'u2', username: 'user2' },
          votes: [{ userId: 'u1', value: 1 }],
        },
      ];

      prisma.client.comment.findMany.mockResolvedValue(rawComments);

      const result = await service.findByPost('post-1', 'u1');

      expect(prisma.client.comment.findMany).toHaveBeenCalledWith({
        where: { postId: 'post-1' },
        orderBy: { createdAt: 'asc' },
        include: expect.any(Object),
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('c1');
      expect(result[0].upvotes).toBe(2);
      expect(result[0].downvotes).toBe(1);
      expect(result[0].myVote).toBe(1);
      expect(result[0].replies).toHaveLength(1);
      expect(result[0].replies[0].id).toBe('c2');
      expect(result[0].replies[0].myVote).toBe(1);
    });
  });

  describe('create', () => {
    it('should throw BadRequestException if postId is missing', async () => {
      await expect(
        service.create('u1', { content: 'hello' } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if post does not exist', async () => {
      prisma.client.post.findUnique.mockResolvedValue(null);

      await expect(
        service.create('u1', { postId: 'non-existent', content: 'hello' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if parent comment does not exist', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'p1' });
      prisma.client.comment.findUnique.mockResolvedValue(null);

      await expect(
        service.create('u1', { postId: 'p1', content: 'hello', parentCommentId: 'missing-c' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if parent comment belongs to different post', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'p1' });
      prisma.client.comment.findUnique.mockResolvedValue({ id: 'c-parent', postId: 'other-p' });

      await expect(
        service.create('u1', { postId: 'p1', content: 'hello', parentCommentId: 'c-parent' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create top-level comment and notify post author', async () => {
      prisma.client.post.findUnique.mockResolvedValue({
        id: 'p1',
        title: 'Post Title',
        authorId: 'post-author',
        slug: 'post-slug',
      });
      const createdComment = {
        id: 'new-c',
        content: 'Great post!',
        authorId: 'commenter-1',
        author: { id: 'commenter-1', username: 'alex', displayName: 'Alex' },
      };
      prisma.client.comment.create.mockResolvedValue(createdComment);

      const result = await service.create('commenter-1', { postId: 'p1', content: 'Great post!' });

      expect(prisma.client.comment.create).toHaveBeenCalledWith({
        data: {
          content: 'Great post!',
          authorId: 'commenter-1',
          postId: 'p1',
          parentCommentId: null,
        },
        include: expect.any(Object),
      });
      expect(notificationsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'post-author',
          type: 'NEW_COMMENT',
          entityId: 'post-slug',
        }),
      );
      expect(result).toEqual(createdComment);
    });

    it('should create reply comment and notify parent comment author', async () => {
      prisma.client.post.findUnique.mockResolvedValue({
        id: 'p1',
        title: 'Post Title',
        authorId: 'post-author',
        slug: 'post-slug',
      });
      prisma.client.comment.findUnique.mockResolvedValue({
        id: 'parent-c',
        authorId: 'parent-author',
        postId: 'p1',
      });
      const replyComment = {
        id: 'reply-c',
        content: 'I agree!',
        authorId: 'replier-1',
        author: { id: 'replier-1', username: 'sam', displayName: null },
      };
      prisma.client.comment.create.mockResolvedValue(replyComment);

      await service.create('replier-1', {
        postId: 'p1',
        content: 'I agree!',
        parentCommentId: 'parent-c',
      });

      expect(notificationsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'parent-author',
          type: 'REPLY_COMMENT',
          entityId: 'post-slug',
        }),
      );
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException if comment not found', async () => {
      prisma.client.comment.findUnique.mockResolvedValue(null);

      await expect(service.remove('c1', 'u1', UserRole.MEMBER)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if user is neither author nor ADMIN', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({ id: 'c1', authorId: 'author-id' });

      await expect(service.remove('c1', 'other-user', UserRole.MEMBER)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should delete comment if user is author', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({ id: 'c1', authorId: 'author-id' });
      prisma.client.comment.delete.mockResolvedValue({ id: 'c1' });

      await service.remove('c1', 'author-id', UserRole.MEMBER);

      expect(prisma.client.comment.delete).toHaveBeenCalledWith({ where: { id: 'c1' } });
    });

    it('should delete comment if user is ADMIN', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({ id: 'c1', authorId: 'author-id' });
      prisma.client.comment.delete.mockResolvedValue({ id: 'c1' });

      await service.remove('c1', 'admin-id', UserRole.ADMIN);

      expect(prisma.client.comment.delete).toHaveBeenCalledWith({ where: { id: 'c1' } });
    });
  });

  describe('vote', () => {
    it('should throw NotFoundException if comment does not exist', async () => {
      prisma.client.comment.findUnique.mockResolvedValue(null);

      await expect(service.vote('c1', 'u1', 1)).rejects.toThrow(NotFoundException);
    });

    it('should create new upvote (+10 credit) and notify author', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({
        id: 'c1',
        authorId: 'author-id',
        post: { title: 'Math Post', slug: 'math-post' },
      });
      prisma.client.vote.findUnique.mockResolvedValue(null);
      prisma.client.user.findUnique.mockResolvedValue({ username: 'voter', displayName: 'Voter' });

      const result = await service.vote('c1', 'voter-id', 1);

      expect(prisma.client.vote.create).toHaveBeenCalledWith({
        data: { userId: 'voter-id', commentId: 'c1', value: 1 },
      });
      expect(gamificationService.updateCreditPoints).toHaveBeenCalledWith('author-id', 10);
      expect(result).toEqual({ voted: true, value: 1 });
    });

    it('should create new downvote (-2 credit)', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({
        id: 'c1',
        authorId: 'author-id',
        post: { title: 'Math Post', slug: 'math-post' },
      });
      prisma.client.vote.findUnique.mockResolvedValue(null);

      const result = await service.vote('c1', 'voter-id', -1);

      expect(prisma.client.vote.create).toHaveBeenCalledWith({
        data: { userId: 'voter-id', commentId: 'c1', value: -1 },
      });
      expect(gamificationService.updateCreditPoints).toHaveBeenCalledWith('author-id', -2);
      expect(result).toEqual({ voted: true, value: -1 });
    });

    it('should toggle off vote if user votes the same direction again', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({
        id: 'c1',
        authorId: 'author-id',
      });
      prisma.client.vote.findUnique.mockResolvedValue({
        id: 'vote-1',
        value: 1,
      });

      const result = await service.vote('c1', 'voter-id', 1);

      expect(prisma.client.vote.delete).toHaveBeenCalledWith({ where: { id: 'vote-1' } });
      expect(gamificationService.updateCreditPoints).toHaveBeenCalledWith('author-id', -10);
      expect(result).toEqual({ voted: false, value: null });
    });

    it('should switch direction and update credit points by 12 points', async () => {
      prisma.client.comment.findUnique.mockResolvedValue({
        id: 'c1',
        authorId: 'author-id',
        post: { title: 'Math Post', slug: 'math-post' },
      });
      prisma.client.vote.findUnique.mockResolvedValue({
        id: 'vote-1',
        value: -1,
      });

      // Switch from -1 to 1: diff should be +12
      const result = await service.vote('c1', 'voter-id', 1);

      expect(prisma.client.vote.update).toHaveBeenCalledWith({
        where: { id: 'vote-1' },
        data: { value: 1 },
      });
      expect(gamificationService.updateCreditPoints).toHaveBeenCalledWith('author-id', 12);
      expect(result).toEqual({ voted: true, value: 1 });
    });
  });
});
