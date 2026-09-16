import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BadgeRuleType } from '@lensmath/db';

@Injectable()
export class GamificationService {
  private readonly logger = new Logger(GamificationService.name);

  constructor(private prisma: PrismaService) {}

  async updateCreditPoints(userId: string, pointsDiff: number): Promise<void> {
    try {
      await this.prisma.client.user.update({
        where: { id: userId },
        data: {
          creditPoints: {
            increment: pointsDiff,
          },
        },
      });
      // Optionally trigger evaluateBadges here if points changed
      await this.evaluateBadges(userId);
    } catch (error) {
      this.logger.error(`Failed to update credit points for user ${userId}: ${error.message}`);
    }
  }

  async evaluateBadges(userId: string): Promise<void> {
    try {
      const user = await this.prisma.client.user.findUnique({
        where: { id: userId },
        include: {
          badges: true,
          _count: {
            select: { posts: true, answers: true, questions: true },
          },
        },
      });

      if (!user) return;

      const solvedAnswersCount = await this.prisma.client.answer.count({
        where: { authorId: userId, isSolved: true },
      });

      const allBadges = await this.prisma.client.badge.findMany();
      
      const newBadges: string[] = [];

      for (const badge of allBadges) {
        // Skip if user already has this badge
        if (user.badges.some((ub) => ub.badgeId === badge.id)) {
          continue;
        }

        let conditionMet = false;

        switch (badge.ruleType) {
          case BadgeRuleType.CREDIT_POINTS:
            conditionMet = user.creditPoints >= badge.targetValue;
            break;
          case BadgeRuleType.SOLVED_ANSWERS:
            conditionMet = solvedAnswersCount >= badge.targetValue;
            break;
          case BadgeRuleType.POST_COUNT:
            conditionMet = user._count.posts >= badge.targetValue;
            break;
          // Add VOTE_COUNT logic if needed
        }

        if (conditionMet) {
          await this.prisma.client.userBadge.create({
            data: {
              userId: user.id,
              badgeId: badge.id,
            },
          });
          
          // Optionally send notification here
          await this.prisma.client.notification.create({
            data: {
              userId: user.id,
              type: 'NEW_BADGE',
              title: 'Huy hiệu mới!',
              message: `Bạn vừa nhận được huy hiệu: ${badge.name}`,
            }
          });

          newBadges.push(badge.name);
          this.logger.log(`Awarded badge ${badge.name} to user ${userId}`);
        }
      }
    } catch (error) {
      this.logger.error(`Failed to evaluate badges for user ${userId}: ${error.message}`);
    }
  }
}
