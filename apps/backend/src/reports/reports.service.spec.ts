import { Test, TestingModule } from '@nestjs/testing';
import { ReportsService } from './reports.service';
import { PrismaService } from '../prisma/prisma.service';
import { GamificationService } from '../users/gamification.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReportStatus } from '@lensmath/db';

describe('ReportsService', () => {
  let service: ReportsService;
  let prisma: any;
  let gamificationService: any;
  let notificationsService: any;

  beforeEach(async () => {
    prisma = {
      client: {
        report: {
          findFirst: jest.fn(),
          findMany: jest.fn(),
          create: jest.fn(),
          updateMany: jest.fn(),
          count: jest.fn(),
        },
        post: {
          findUnique: jest.fn(),
          update: jest.fn(),
          delete: jest.fn(),
        },
        comment: {
          findUnique: jest.fn(),
          delete: jest.fn(),
        },
        user: {
          findUnique: jest.fn(),
          update: jest.fn(),
        },
      },
    };

    gamificationService = {
      updateCreditPoints: jest.fn().mockResolvedValue(undefined),
    };

    notificationsService = {
      create: jest.fn().mockResolvedValue({}),
      createMany: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: PrismaService, useValue: prisma },
        { provide: GamificationService, useValue: gamificationService },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw BadRequestException if reporterId is missing', async () => {
      await expect(
        service.create({ reason: 'spam', postId: 'p1' } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if reason is empty', async () => {
      await expect(
        service.create({ reporterId: 'u1', reason: '   ', postId: 'p1' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if user reports themselves', async () => {
      await expect(
        service.create({
          reporterId: 'u1',
          reportedUserId: 'u1',
          reason: 'Spam',
        }),
      ).rejects.toThrow('Bạn không thể tự báo cáo tài khoản của chính mình.');
    });

    it('should throw BadRequestException if user reports their own post', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ authorId: 'u1' });

      await expect(
        service.create({
          reporterId: 'u1',
          postId: 'p1',
          reason: 'Spam',
        }),
      ).rejects.toThrow('Bạn không thể tự báo cáo bài viết của chính mình.');
    });

    it('should throw NotFoundException if reported post does not exist', async () => {
      prisma.client.post.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          reporterId: 'u1',
          postId: 'non-existent',
          reason: 'Spam',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if user already reported this entity', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ authorId: 'other-user' });
      prisma.client.report.findFirst.mockResolvedValue({ id: 'existing-rep' });

      await expect(
        service.create({
          reporterId: 'u1',
          postId: 'p1',
          reason: 'Spam',
        }),
      ).rejects.toThrow('Bạn đã gửi báo cáo cho nội dung/người dùng này rồi.');
    });

    it('should create report successfully when valid', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ authorId: 'other-user' });
      prisma.client.report.findFirst.mockResolvedValue(null);
      prisma.client.report.create.mockResolvedValue({
        id: 'rep-1',
        reason: 'Spam nội dung',
        reporterId: 'u1',
        postId: 'p1',
        status: ReportStatus.PENDING,
      });
      prisma.client.report.count.mockResolvedValue(5);

      const result = await service.create({
        reporterId: 'u1',
        postId: 'p1',
        reason: 'Spam nội dung',
      });

      expect(prisma.client.report.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          reporterId: 'u1',
          postId: 'p1',
          reason: 'Spam nội dung',
          status: ReportStatus.PENDING,
        }),
      });
      expect(result).toHaveProperty('report');
      expect(result.message).toContain('thành công');
    });

    it('should auto-archive post if report count reaches threshold (20)', async () => {
      prisma.client.post.findUnique.mockResolvedValue({ authorId: 'other-user' });
      prisma.client.report.findFirst.mockResolvedValue(null);
      prisma.client.report.create.mockResolvedValue({ id: 'rep-20' });
      prisma.client.report.count.mockResolvedValue(20);

      await service.create({
        reporterId: 'u1',
        postId: 'p-threshold',
        reason: 'Vi phạm nghiêm trọng',
      });

      expect(prisma.client.post.update).toHaveBeenCalledWith({
        where: { id: 'p-threshold' },
        data: { status: 'ARCHIVED' },
      });
    });
  });

  describe('resolveReports', () => {
    const adminUser = { id: 'admin-1', username: 'admin' };

    it('should throw NotFoundException if no reports found for target', async () => {
      prisma.client.report.findMany.mockResolvedValue([]);

      await expect(
        service.resolveReports(
          {
            targetType: 'post',
            targetId: 'p1',
            decision: 'AGREE',
          },
          adminUser,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should resolve reports with DISAGREE and mark as DISMISSED', async () => {
      const mockReports = [
        { id: 'rep-1', reporterId: 'r1', postId: 'p1' },
        { id: 'rep-2', reporterId: 'r2', postId: 'p1' },
      ];
      prisma.client.report.findMany.mockResolvedValue(mockReports);
      prisma.client.report.updateMany.mockResolvedValue({ count: 2 });
      prisma.client.post.findUnique.mockResolvedValue({ id: 'p1', title: 'Post 1' });

      const result = await service.resolveReports(
        {
          targetType: 'post',
          targetId: 'p1',
          decision: 'DISAGREE',
          adminNote: 'Nội dung bình thường',
        },
        adminUser,
      );

      expect(prisma.client.report.updateMany).toHaveBeenCalledWith({
        where: expect.objectContaining({ postId: 'p1' }),
        data: expect.objectContaining({ status: ReportStatus.DISMISSED }),
      });
      expect(result.success).toBe(true);
      expect(result.affectedReports).toBe(2);
      expect(notificationsService.createMany).toHaveBeenCalled();
    });

    it('should resolve reports with AGREE, delete post and deduct credit', async () => {
      const mockReports = [
        { id: 'rep-1', reporterId: 'r1', postId: 'p1' },
      ];
      prisma.client.report.findMany.mockResolvedValue(mockReports);
      prisma.client.report.updateMany.mockResolvedValue({ count: 1 });
      prisma.client.post.findUnique.mockResolvedValue({
        id: 'p1',
        title: 'Spam Post',
        authorId: 'spammer-id',
      });
      prisma.client.post.delete.mockResolvedValue({});

      const result = await service.resolveReports(
        {
          targetType: 'post',
          targetId: 'p1',
          decision: 'AGREE',
          penalty: {
            deleteContent: true,
            deductCredits: 50,
            banDuration: 'none',
          },
        },
        adminUser,
      );

      expect(prisma.client.report.updateMany).toHaveBeenCalledWith({
        where: expect.objectContaining({ postId: 'p1' }),
        data: expect.objectContaining({ status: ReportStatus.RESOLVED }),
      });
      expect(prisma.client.post.delete).toHaveBeenCalledWith({ where: { id: 'p1' } });
      expect(gamificationService.updateCreditPoints).toHaveBeenCalledWith('spammer-id', -50);
      expect(result.success).toBe(true);
      expect(result.affectedReports).toBe(1);
    });
  });

  describe('handleUserPenalty', () => {
    const adminUser = { id: 'admin-1', username: 'admin' };

    it('should throw NotFoundException if user to penalize does not exist', async () => {
      prisma.client.user.findUnique.mockResolvedValue(null);

      await expect(
        service.handleUserPenalty(
          {
            userId: 'non-existent',
            action: 'BAN',
            banDuration: 'permanent',
          } as any,
          adminUser,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should apply permanent ban', async () => {
      const targetUser = { id: 'bad-user', username: 'troll' };
      prisma.client.user.findUnique.mockResolvedValue(targetUser);
      prisma.client.user.update.mockResolvedValue(targetUser);

      const result = await service.handleUserPenalty(
        {
          userId: 'bad-user',
          action: 'BAN',
          banDuration: 'permanent',
          reason: 'Nghiêm trọng',
        } as any,
        adminUser,
      );

      expect(prisma.client.user.update).toHaveBeenCalledWith({
        where: { id: 'bad-user' },
        data: expect.objectContaining({
          isBanned: true,
          bannedUntil: null,
          banReason: 'Nghiêm trọng',
        }),
      });
      expect(notificationsService.create).toHaveBeenCalled();
      expect(result.message).toContain('thành công');
    });

    it('should handle UNBAN action', async () => {
      const targetUser = { id: 'banned-user', username: 'reformed' };
      prisma.client.user.findUnique.mockResolvedValue(targetUser);
      prisma.client.user.update.mockResolvedValue(targetUser);

      const result = await service.handleUserPenalty(
        {
          userId: 'banned-user',
          action: 'UNBAN',
        } as any,
        adminUser,
      );

      expect(prisma.client.user.update).toHaveBeenCalledWith({
        where: { id: 'banned-user' },
        data: { isBanned: false, bannedUntil: null, banReason: null },
      });
      expect(result.message).toContain('mở khóa');
    });

    it('should handle ADJUST_CREDITS action', async () => {
      const targetUser = { id: 'user-1', username: 'alex' };
      prisma.client.user.findUnique.mockResolvedValue(targetUser);

      const result = await service.handleUserPenalty(
        {
          userId: 'user-1',
          action: 'ADJUST_CREDITS',
          creditPointsDiff: -20,
          reason: 'Trừ điểm vi phạm nhẹ',
        } as any,
        adminUser,
      );

      expect(gamificationService.updateCreditPoints).toHaveBeenCalledWith('user-1', -20);
      expect(notificationsService.create).toHaveBeenCalled();
      expect(result.message).toContain('cập nhật điểm uy tín');
    });
  });
});
