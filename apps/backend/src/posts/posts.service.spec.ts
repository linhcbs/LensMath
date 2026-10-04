import { Test, TestingModule } from '@nestjs/testing';
import { PostsService } from './posts.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PostStatus, UserRole } from '@lensmath/db';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';

describe('PostsService', () => {
  let service: PostsService;
  let prisma: any;
  let notificationsService: any;

  beforeEach(async () => {
    prisma = {
      client: {
        post: {
          create: jest.fn(),
          count: jest.fn(),
          findMany: jest.fn(),
          findFirst: jest.fn(),
          findUnique: jest.fn(),
          update: jest.fn(),
          delete: jest.fn(),
        },
      },
    };

    notificationsService = {
      create: jest.fn().mockResolvedValue({}),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<PostsService>(PostsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw BadRequestException if mediaUrls exceeds 6', async () => {
      const dto: any = {
        title: 'Post Title',
        content: 'Content',
        mediaUrls: ['1', '2', '3', '4', '5', '6', '7'],
      };

      await expect(service.create('author-1', dto)).rejects.toThrow(BadRequestException);
    });

    it('should create a post with normalized tags and generated slug', async () => {
      const dto: any = {
        title: 'Hình học Giải tích Đồ họa & LaTeX',
        content: 'Nội dung bài viết',
        tags: ['#Calculus', '  Geometry  '],
        mediaUrls: ['url1', 'url2'],
      };

      const mockCreated = { id: 'post-1', ...dto, slug: 'hinh-hoc-giai-tich-do-hoa-latex-abc12' };
      prisma.client.post.create.mockResolvedValue(mockCreated);

      const result = await service.create('author-1', dto);

      expect(prisma.client.post.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: dto.title,
          content: dto.content,
          authorId: 'author-1',
          status: PostStatus.DRAFT,
          locale: 'vi',
          tags: {
            connectOrCreate: [
              { where: { name: 'calculus' }, create: { name: 'calculus' } },
              { where: { name: 'geometry' }, create: { name: 'geometry' } },
            ],
          },
        }),
        include: expect.any(Object),
      });
      expect(result).toEqual(mockCreated);
    });
  });

  describe('findAll', () => {
    it('should query posts with default published status and pagination', async () => {
      prisma.client.post.count.mockResolvedValue(25);
      prisma.client.post.findMany.mockResolvedValue([{ id: 'p1' }, { id: 'p2' }]);

      const result = await service.findAll({ page: 2, limit: 10 });

      expect(prisma.client.post.findMany).toHaveBeenCalledWith({
        where: { status: PostStatus.PUBLISHED },
        skip: 10,
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: expect.any(Object),
      });
      expect(result.meta).toEqual({
        total: 25,
        page: 2,
        limit: 10,
        totalPages: 3,
      });
    });

    it('should filter by multi-tags comma-separated', async () => {
      prisma.client.post.count.mockResolvedValue(1);
      prisma.client.post.findMany.mockResolvedValue([{ id: 'p1' }]);

      await service.findAll({ tags: 'calculus, #algebra' });

      expect(prisma.client.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            tags: { some: { name: { in: ['calculus', 'algebra'] } } },
          }),
        }),
      );
    });

    it('should filter by authorId and allow status filtering for owner', async () => {
      prisma.client.post.count.mockResolvedValue(1);
      prisma.client.post.findMany.mockResolvedValue([{ id: 'p1' }]);

      await service.findAll({ authorId: 'user-1', status: PostStatus.DRAFT }, 'user-1');

      expect(prisma.client.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            authorId: 'user-1',
            status: PostStatus.DRAFT,
          }),
        }),
      );
    });

    it('should search title and content case-insensitively', async () => {
      prisma.client.post.count.mockResolvedValue(1);
      prisma.client.post.findMany.mockResolvedValue([]);

      await service.findAll({ search: 'Euler' });

      expect(prisma.client.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { title: { contains: 'Euler', mode: 'insensitive' } },
              { content: { contains: 'Euler', mode: 'insensitive' } },
            ],
          }),
        }),
      );
    });

    it('should sort by views and comments', async () => {
      prisma.client.post.count.mockResolvedValue(0);
      prisma.client.post.findMany.mockResolvedValue([]);

      await service.findAll({ sortBy: 'views' });
      expect(prisma.client.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { viewCount: 'desc' } }),
      );

      await service.findAll({ sortBy: 'comments' });
      expect(prisma.client.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { comments: { _count: 'desc' } } }),
      );
    });
  });

  describe('findOne', () => {
    it('should find by UUID if valid UUID format', async () => {
      const uuid = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      prisma.client.post.findFirst.mockResolvedValue({ id: uuid, title: 'Test Post', status: PostStatus.PUBLISHED });

      const result = await service.findOne(uuid);

      expect(prisma.client.post.findFirst).toHaveBeenCalledWith({
        where: { id: uuid },
        include: expect.any(Object),
      });
      expect(result.id).toBe(uuid);
    });

    it('should find by slug if not UUID', async () => {
      const slug = 'bai-viet-toan-hoc-12345';
      prisma.client.post.findFirst.mockResolvedValue({ id: 'p1', slug, status: PostStatus.PUBLISHED });

      const result = await service.findOne(slug);

      expect(prisma.client.post.findFirst).toHaveBeenCalledWith({
        where: { slug },
        include: expect.any(Object),
      });
      expect(result.slug).toBe(slug);
    });

    it('should throw NotFoundException if post not found', async () => {
      prisma.client.post.findFirst.mockResolvedValue(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('registerView', () => {
    it('should throw NotFoundException if post not found', async () => {
      prisma.client.post.findUnique.mockResolvedValue(null);

      await expect(service.registerView('post-1', 'client-ip-1')).rejects.toThrow(NotFoundException);
    });

    it('should increment view count on first visit', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'post-1', viewCount: 5 });
      prisma.client.post.update.mockResolvedValue({
        id: 'post-1',
        title: 'Math Post',
        slug: 'math-post',
        viewCount: 6,
        authorId: 'author-1',
      });

      const result = await service.registerView('post-1', 'client-unique-1');

      expect(result).toEqual({ incremented: true, viewCount: 6 });
      expect(prisma.client.post.update).toHaveBeenCalledWith({
        where: { id: 'post-1' },
        data: { viewCount: { increment: 1 } },
        select: expect.any(Object),
      });
    });

    it('should not increment view count within 3 hours cooldown', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'post-cooldown', viewCount: 10 });
      prisma.client.post.update.mockResolvedValue({
        id: 'post-cooldown',
        title: 'Math Post',
        slug: 'math-post',
        viewCount: 11,
        authorId: 'author-1',
      });

      // First call -> increments
      await service.registerView('post-cooldown', 'client-cooldown');

      // Second call immediately -> returns without increment
      const secondResult = await service.registerView('post-cooldown', 'client-cooldown');
      expect(secondResult).toEqual({ incremented: false, viewCount: 10 });
    });

    it('should send notification when milestone view count is reached', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'post-milestone', viewCount: 9 });
      prisma.client.post.update.mockResolvedValue({
        id: 'post-milestone',
        title: 'Great Article',
        slug: 'great-article',
        viewCount: 10, // 10 is in VIEW_MILESTONES
        authorId: 'author-milestone',
      });

      const result = await service.registerView('post-milestone', 'client-milestone');

      expect(result).toEqual({ incremented: true, viewCount: 10 });
      expect(notificationsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'author-milestone',
          type: 'POST_VIEWS_MILESTONE',
          entityId: 'great-article',
        }),
      );
    });

    it('should use Redis SET NX EX when Redis client is provided and ready', async () => {
      const mockRedis: any = {
        status: 'ready',
        set: jest.fn().mockResolvedValue('OK'),
      };

      const customModule: TestingModule = await Test.createTestingModule({
        providers: [
          PostsService,
          { provide: PrismaService, useValue: prisma },
          { provide: NotificationsService, useValue: notificationsService },
          { provide: 'REDIS_CLIENT', useValue: mockRedis },
        ],
      }).compile();

      const redisService = customModule.get<PostsService>(PostsService);

      prisma.client.post.findUnique.mockResolvedValue({ id: 'redis-post', viewCount: 20 });
      prisma.client.post.update.mockResolvedValue({
        id: 'redis-post',
        title: 'Redis Post',
        slug: 'redis-post',
        viewCount: 21,
        authorId: 'redis-author',
      });

      const result = await redisService.registerView('redis-post', 'client-ip');
      expect(mockRedis.set).toHaveBeenCalledWith('view:client-ip:redis-post', '1', 'EX', 10800, 'NX');
      expect(result).toEqual({ incremented: true, viewCount: 21 });

      // If Redis returns null (already seen)
      mockRedis.set.mockResolvedValue(null);
      const secondResult = await redisService.registerView('redis-post', 'client-ip');
      expect(secondResult).toEqual({ incremented: false, viewCount: 20 });
    });
  });

  describe('update', () => {
    it('should throw NotFoundException if post not found', async () => {
      prisma.client.post.findUnique.mockResolvedValue(null);

      await expect(
        service.update('post-1', 'user-1', UserRole.MEMBER, { title: 'New' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user is not author and not ADMIN', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'post-1', authorId: 'other-user' });

      await expect(
        service.update('post-1', 'user-1', UserRole.MEMBER, { title: 'New' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException if mediaUrls exceeds 6', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'post-1', authorId: 'user-1' });

      await expect(
        service.update('post-1', 'user-1', UserRole.MEMBER, {
          mediaUrls: ['1', '2', '3', '4', '5', '6', '7'],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow author to update post and regenerate slug if title changes', async () => {
      prisma.client.post.findUnique.mockResolvedValue({
        id: 'post-1',
        title: 'Old Title',
        authorId: 'user-1',
      });
      prisma.client.post.update.mockResolvedValue({ id: 'post-1', title: 'New Title' });

      await service.update('post-1', 'user-1', UserRole.MEMBER, {
        title: 'New Title',
        content: 'Updated content',
      });

      expect(prisma.client.post.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'post-1' },
          data: expect.objectContaining({
            title: 'New Title',
            slug: expect.stringMatching(/^new-title-/),
            content: 'Updated content',
          }),
        }),
      );
    });

    it('should allow ADMIN to update any post', async () => {
      prisma.client.post.findUnique.mockResolvedValue({
        id: 'post-1',
        title: 'Some Title',
        authorId: 'user-1',
      });
      prisma.client.post.update.mockResolvedValue({ id: 'post-1', title: 'Some Title' });

      await service.update('post-1', 'admin-id', UserRole.ADMIN, { content: 'Admin mod' });

      expect(prisma.client.post.update).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException if post not found', async () => {
      prisma.client.post.findUnique.mockResolvedValue(null);

      await expect(service.remove('post-1', 'user-1', UserRole.MEMBER)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if not author and not ADMIN', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'post-1', authorId: 'author-1' });

      await expect(service.remove('post-1', 'other-user', UserRole.MEMBER)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should delete post successfully when caller is author', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'post-1', authorId: 'author-1' });
      prisma.client.post.delete.mockResolvedValue({});

      const result = await service.remove('post-1', 'author-1', UserRole.MEMBER);

      expect(prisma.client.post.delete).toHaveBeenCalledWith({ where: { id: 'post-1' } });
      expect(result).toEqual({ message: 'Xoá bài viết thành công' });
    });

    it('should delete post successfully when caller is ADMIN', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ id: 'post-1', authorId: 'author-1' });
      prisma.client.post.delete.mockResolvedValue({});

      const result = await service.remove('post-1', 'admin-1', UserRole.ADMIN);

      expect(prisma.client.post.delete).toHaveBeenCalledWith({ where: { id: 'post-1' } });
      expect(result).toEqual({ message: 'Xoá bài viết thành công' });
    });
  });
});
