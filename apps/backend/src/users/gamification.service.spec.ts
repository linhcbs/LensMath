import { Test, TestingModule } from '@nestjs/testing';
import { GamificationService } from './gamification.service';
import { PrismaService } from '../prisma/prisma.service';
import { BadgeRuleType } from '@lensmath/db';

describe('GamificationService', () => {
  let service: GamificationService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      client: {
        user: {
          update: jest.fn(),
          findUnique: jest.fn(),
        },
        answer: {
          count: jest.fn(),
        },
        badge: {
          findMany: jest.fn(),
        },
        userBadge: {
          create: jest.fn(),
          createMany: jest.fn(),
        },
        notification: {
          create: jest.fn(),
          createMany: jest.fn(),
        },
        $transaction: jest.fn().mockImplementation((ops) => Promise.all(ops)),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamificationService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<GamificationService>(GamificationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('updateCreditPoints', () => {
    it('should increment user credit points and trigger evaluateBadges', async () => {
      prisma.client.user.update.mockResolvedValue({});
      jest.spyOn(service, 'evaluateBadges').mockResolvedValue(undefined);

      await service.updateCreditPoints('user-1', 10);

      expect(prisma.client.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { creditPoints: { increment: 10 } },
      });
      expect(service.evaluateBadges).toHaveBeenCalledWith('user-1');
    });

    it('should handle error without throwing unhandled rejection', async () => {
      prisma.client.user.update.mockRejectedValue(new Error('DB Error'));

      await expect(service.updateCreditPoints('user-1', 10)).resolves.not.toThrow();
    });
  });

  describe('evaluateBadges', () => {
    it('should do nothing if user is not found', async () => {
      prisma.client.user.findUnique.mockResolvedValue(null);

      await service.evaluateBadges('user-1');

      expect(prisma.client.badge.findMany).not.toHaveBeenCalled();
    });

    it('should award CREDIT_POINTS badge when target reached and user does not have it yet', async () => {
      const user = {
        id: 'user-1',
        creditPoints: 100,
        badges: [],
        _count: { posts: 0, answers: 0, questions: 0 },
      };
      const badges = [
        {
          id: 'b1',
          name: 'Điểm cao thủ',
          ruleType: BadgeRuleType.CREDIT_POINTS,
          targetValue: 100,
        },
      ];

      prisma.client.user.findUnique.mockResolvedValue(user);
      prisma.client.answer.count.mockResolvedValue(0);
      prisma.client.badge.findMany.mockResolvedValue(badges);

      await service.evaluateBadges('user-1');

      expect(prisma.client.$transaction).toHaveBeenCalled();
      expect(prisma.client.userBadge.createMany).toHaveBeenCalledWith({
        data: [{ userId: 'user-1', badgeId: 'b1' }],
        skipDuplicates: true,
      });
      expect(prisma.client.notification.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            userId: 'user-1',
            type: 'NEW_BADGE',
            message: expect.stringContaining('Điểm cao thủ'),
          }),
        ],
      });
    });

    it('should skip badge if user already has it', async () => {
      const user = {
        id: 'user-1',
        creditPoints: 150,
        badges: [{ badgeId: 'b1' }],
        _count: { posts: 0, answers: 0, questions: 0 },
      };
      const badges = [
        {
          id: 'b1',
          name: 'Điểm cao thủ',
          ruleType: BadgeRuleType.CREDIT_POINTS,
          targetValue: 100,
        },
      ];

      prisma.client.user.findUnique.mockResolvedValue(user);
      prisma.client.answer.count.mockResolvedValue(0);
      prisma.client.badge.findMany.mockResolvedValue(badges);

      await service.evaluateBadges('user-1');

      expect(prisma.client.userBadge.createMany).not.toHaveBeenCalled();
      expect(prisma.client.$transaction).not.toHaveBeenCalled();
    });

    it('should award SOLVED_ANSWERS and POST_COUNT badges when conditions are met in single transaction', async () => {
      const user = {
        id: 'user-2',
        creditPoints: 50,
        badges: [],
        _count: { posts: 10, answers: 5, questions: 1 },
      };
      const badges = [
        {
          id: 'b2',
          name: 'Thần Giải Toán',
          ruleType: BadgeRuleType.SOLVED_ANSWERS,
          targetValue: 5,
        },
        {
          id: 'b3',
          name: 'Nhà Viết Bài Tích Cực',
          ruleType: BadgeRuleType.POST_COUNT,
          targetValue: 10,
        },
      ];

      prisma.client.user.findUnique.mockResolvedValue(user);
      prisma.client.answer.count.mockResolvedValue(5);
      prisma.client.badge.findMany.mockResolvedValue(badges);

      await service.evaluateBadges('user-2');

      expect(prisma.client.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.client.userBadge.createMany).toHaveBeenCalledWith({
        data: [
          { userId: 'user-2', badgeId: 'b2' },
          { userId: 'user-2', badgeId: 'b3' },
        ],
        skipDuplicates: true,
      });
      expect(prisma.client.notification.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({ userId: 'user-2', type: 'NEW_BADGE', message: expect.stringContaining('Thần Giải Toán') }),
          expect.objectContaining({ userId: 'user-2', type: 'NEW_BADGE', message: expect.stringContaining('Nhà Viết Bài Tích Cực') }),
        ],
      });
    });
  });
});
