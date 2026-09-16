import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GamificationService } from '../users/gamification.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ReportStatus, Prisma } from '@lensmath/db';

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsNumber,
  IsBoolean,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class PenaltyDto {
  @IsOptional()
  @IsEnum(['1d', '3d', '7d', '10d', '30d', 'permanent', 'none'])
  banDuration?: '1d' | '3d' | '7d' | '10d' | '30d' | 'permanent' | 'none';

  @IsOptional()
  @IsNumber()
  deductCredits?: number;

  @IsOptional()
  @IsBoolean()
  deleteContent?: boolean;
}

export class CreateReportDto {
  @IsString()
  @IsNotEmpty({ message: 'Lý do báo cáo không được để trống.' })
  reason: string;

  @IsOptional()
  @IsString()
  details?: string;

  @IsOptional()
  @IsString()
  reporterId?: string;

  @IsOptional()
  @IsString()
  postId?: string;

  @IsOptional()
  @IsString()
  questionId?: string;

  @IsOptional()
  @IsString()
  answerId?: string;

  @IsOptional()
  @IsString()
  commentId?: string;

  @IsOptional()
  @IsString()
  reportedUserId?: string;
}

export class ResolveReportDto {
  @IsString()
  @IsNotEmpty()
  targetType: 'post' | 'comment' | 'user' | 'question' | 'answer';

  @IsString()
  @IsNotEmpty()
  targetId: string;

  @IsOptional()
  @IsString({ each: true })
  reportIds?: string[];

  @IsEnum(['AGREE', 'DISAGREE'])
  decision: 'AGREE' | 'DISAGREE';

  @IsOptional()
  @ValidateNested()
  @Type(() => PenaltyDto)
  penalty?: PenaltyDto;

  @IsOptional()
  @IsString()
  adminNote?: string;
}

export class UserPenaltyDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsEnum(['BAN', 'UNBAN', 'ADJUST_CREDITS'])
  action: 'BAN' | 'UNBAN' | 'ADJUST_CREDITS';

  @IsOptional()
  @IsEnum(['1d', '3d', '7d', '10d', '30d', 'permanent'])
  banDuration?: '1d' | '3d' | '7d' | '10d' | '30d' | 'permanent';

  @IsOptional()
  @IsNumber()
  creditPointsDiff?: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);
  private readonly REPORT_THRESHOLD = 20;

  constructor(
    private prisma: PrismaService,
    private gamificationService: GamificationService,
    private notificationsService: NotificationsService,
  ) {}

  /**
   * Tạo một report mới.
   * Ràng buộc: Một người dùng chỉ được report 1 lần cho 1 chủ thể cụ thể.
   */
  async create(data: CreateReportDto) {
    if (!data.reporterId) {
      throw new BadRequestException('Vui lòng đăng nhập để báo cáo.');
    }

    if (!data.reason || !data.reason.trim()) {
      throw new BadRequestException('Lý do báo cáo không được để trống.');
    }

    if (!data.postId && !data.commentId && !data.reportedUserId && !data.questionId && !data.answerId) {
      throw new BadRequestException('Chủ thể cần báo cáo không hợp lệ.');
    }

    // 1. Kiểm tra tự báo cáo chính mình
    if (data.reportedUserId && data.reportedUserId === data.reporterId) {
      throw new BadRequestException('Bạn không thể tự báo cáo tài khoản của chính mình.');
    }

    if (data.postId) {
      const post = await this.prisma.client.post.findUnique({
        where: { id: data.postId },
        select: { authorId: true },
      });
      if (!post) throw new NotFoundException('Bài viết không tồn tại.');
      if (post.authorId === data.reporterId) {
        throw new BadRequestException('Bạn không thể tự báo cáo bài viết của chính mình.');
      }
    }

    if (data.commentId) {
      const comment = await this.prisma.client.comment.findUnique({
        where: { id: data.commentId },
        select: { authorId: true },
      });
      if (!comment) throw new NotFoundException('Bình luận không tồn tại.');
      if (comment.authorId === data.reporterId) {
        throw new BadRequestException('Bạn không thể tự báo cáo bình luận của chính mình.');
      }
    }

    // 2. Kiểm tra xem người dùng đã từng gửi report cho chủ thể này chưa (Chỉ 1 lần duy nhất)
    const existingReport = await this.prisma.client.report.findFirst({
      where: {
        reporterId: data.reporterId,
        ...(data.postId ? { postId: data.postId } : {}),
        ...(data.commentId ? { commentId: data.commentId } : {}),
        ...(data.reportedUserId ? { reportedUserId: data.reportedUserId } : {}),
        ...(data.questionId ? { questionId: data.questionId } : {}),
        ...(data.answerId ? { answerId: data.answerId } : {}),
      },
    });

    if (existingReport) {
      throw new BadRequestException('Bạn đã gửi báo cáo cho nội dung/người dùng này rồi.');
    }

    // 3. Tạo report
    const report = await this.prisma.client.report.create({
      data: {
        reason: data.reason.trim(),
        details: data.details?.trim() || null,
        reporterId: data.reporterId,
        postId: data.postId || null,
        commentId: data.commentId || null,
        reportedUserId: data.reportedUserId || null,
        questionId: data.questionId || null,
        answerId: data.answerId || null,
        status: ReportStatus.PENDING,
      },
    });

    // 4. Kiểm tra ngưỡng tự động xử lý (auto-moderation)
    await this.checkThresholdAndAct(data);

    return {
      message: 'Báo cáo vi phạm đã được gửi thành công. Cảm ơn bạn đã hỗ trợ xây dựng cộng đồng!',
      report,
    };
  }

  private async checkThresholdAndAct(data: CreateReportDto) {
    try {
      if (data.postId) {
        const count = await this.prisma.client.report.count({
          where: { postId: data.postId },
        });
        if (count >= this.REPORT_THRESHOLD) {
          this.logger.warn(`Post ${data.postId} has reached report threshold (${count}). Auto-archiving.`);
          await this.prisma.client.post.update({
            where: { id: data.postId },
            data: { status: 'ARCHIVED' },
          });
        }
      }
    } catch (error: any) {
      this.logger.error(`Failed to check report threshold: ${error.message}`);
    }
  }

  /**
   * Lấy danh sách các báo cáo gom nhóm theo Chủ thể (Target Entity)
   * Nhóm thông tin chủ thể trước, danh sách report bên dưới.
   */
  async getGroupedReports(query: { status?: string; type?: string; search?: string }) {
    const { status, type, search } = query;

    // Lấy toàn bộ reports kèm thông tin liên quan
    const where: Prisma.ReportWhereInput = {};
    if (status && status !== 'ALL') {
      where.status = status as ReportStatus;
    }

    const reports = await this.prisma.client.report.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            email: true,
          },
        },
        post: {
          select: {
            id: true,
            title: true,
            slug: true,
            content: true,
            status: true,
            coverImageUrl: true,
            createdAt: true,
            author: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                email: true,
                creditPoints: true,
                isBanned: true,
                bannedUntil: true,
              },
            },
          },
        },
        comment: {
          select: {
            id: true,
            content: true,
            createdAt: true,
            postId: true,
            post: {
              select: {
                id: true,
                title: true,
                slug: true,
              },
            },
            author: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                email: true,
                creditPoints: true,
                isBanned: true,
                bannedUntil: true,
              },
            },
          },
        },
        reportedUser: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
            avatarUrl: true,
            bio: true,
            creditPoints: true,
            role: true,
            isBanned: true,
            bannedUntil: true,
            banReason: true,
            createdAt: true,
          },
        },
      },
    });

    // Grouping map key: `${targetType}_${targetId}`
    const map = new Map<string, {
      targetType: 'post' | 'comment' | 'user';
      targetId: string;
      targetEntity: any;
      reports: any[];
      totalReports: number;
      pendingCount: number;
      resolvedCount: number;
      dismissedCount: number;
      overallStatus: 'PENDING' | 'RESOLVED' | 'DISMISSED';
      latestReportDate: Date;
    }>();

    for (const rep of reports) {
      let targetType: 'post' | 'comment' | 'user' | null = null;
      let targetId = '';
      let targetEntity: any = null;

      if (rep.postId && rep.post) {
        targetType = 'post';
        targetId = rep.postId;
        targetEntity = rep.post;
      } else if (rep.commentId && rep.comment) {
        targetType = 'comment';
        targetId = rep.commentId;
        targetEntity = rep.comment;
      } else if (rep.reportedUserId && rep.reportedUser) {
        targetType = 'user';
        targetId = rep.reportedUserId;
        targetEntity = rep.reportedUser;
      } else if (rep.postId) {
        // Post might have been deleted
        targetType = 'post';
        targetId = rep.postId;
        targetEntity = { id: rep.postId, title: '[Đã bị xóa hoặc không tồn tại]', isDeleted: true };
      } else if (rep.commentId) {
        targetType = 'comment';
        targetId = rep.commentId;
        targetEntity = { id: rep.commentId, content: '[Đã bị xóa hoặc không tồn tại]', isDeleted: true };
      } else if (rep.reportedUserId) {
        targetType = 'user';
        targetId = rep.reportedUserId;
        targetEntity = { id: rep.reportedUserId, username: '[Tài khoản đã bị xóa]', isDeleted: true };
      }

      if (!targetType) continue;

      if (type && type !== 'all' && targetType !== type) {
        continue;
      }

      const key = `${targetType}_${targetId}`;
      if (!map.has(key)) {
        map.set(key, {
          targetType,
          targetId,
          targetEntity,
          reports: [],
          totalReports: 0,
          pendingCount: 0,
          resolvedCount: 0,
          dismissedCount: 0,
          overallStatus: 'PENDING',
          latestReportDate: rep.createdAt,
        });
      }

      const group = map.get(key)!;
      group.reports.push(rep);
      group.totalReports += 1;
      if (rep.status === ReportStatus.PENDING) group.pendingCount += 1;
      if (rep.status === ReportStatus.RESOLVED) group.resolvedCount += 1;
      if (rep.status === ReportStatus.DISMISSED) group.dismissedCount += 1;
    }

    // Determine overallStatus and array
    const groupedList = Array.from(map.values()).map((group) => {
      if (group.pendingCount > 0) {
        group.overallStatus = 'PENDING';
      } else if (group.resolvedCount > 0) {
        group.overallStatus = 'RESOLVED';
      } else {
        group.overallStatus = 'DISMISSED';
      }
      return group;
    });

    // Apply search if provided
    let result = groupedList;
    if (search && search.trim()) {
      const s = search.toLowerCase().trim();
      result = result.filter((g) => {
        if (g.targetType === 'post') {
          return (
            g.targetEntity?.title?.toLowerCase().includes(s) ||
            g.targetEntity?.author?.username?.toLowerCase().includes(s)
          );
        }
        if (g.targetType === 'comment') {
          return (
            g.targetEntity?.content?.toLowerCase().includes(s) ||
            g.targetEntity?.author?.username?.toLowerCase().includes(s)
          );
        }
        if (g.targetType === 'user') {
          return (
            g.targetEntity?.username?.toLowerCase().includes(s) ||
            g.targetEntity?.displayName?.toLowerCase().includes(s) ||
            g.targetEntity?.email?.toLowerCase().includes(s)
          );
        }
        return false;
      });
    }

    return {
      totalEntities: result.length,
      groups: result,
      stats: {
        totalReports: reports.length,
        pending: reports.filter((r) => r.status === ReportStatus.PENDING).length,
        resolved: reports.filter((r) => r.status === ReportStatus.RESOLVED).length,
        dismissed: reports.filter((r) => r.status === ReportStatus.DISMISSED).length,
      },
    };
  }

  /**
   * Duyệt báo cáo (Admin Moderation Action):
   * - Đồng thuận (AGREE): Áp dụng hình phạt (ban, trừ credit, xóa bài/comment), gửi thông báo cho tác giả & người report.
   * - Không đồng thuận (DISAGREE): Không xóa bài, cập nhật DISMISSED, gửi thông báo cho người report.
   */
  async resolveReports(dto: ResolveReportDto, adminUser: any) {
    const { targetType, targetId, decision, penalty, adminNote } = dto;

    // 1. Tìm tất cả các report liên quan đến chủ thể này
    const whereClause: Prisma.ReportWhereInput = {};
    if (targetType === 'post') whereClause.postId = targetId;
    if (targetType === 'comment') whereClause.commentId = targetId;
    if (targetType === 'user') whereClause.reportedUserId = targetId;

    const reports = await this.prisma.client.report.findMany({
      where: whereClause,
      include: { reporter: true },
    });

    if (reports.length === 0) {
      throw new NotFoundException('Không tìm thấy báo cáo nào cho chủ thể này.');
    }

    const reporterIds = Array.from(new Set(reports.map((r) => r.reporterId)));
    const newStatus = decision === 'AGREE' ? ReportStatus.RESOLVED : ReportStatus.DISMISSED;

    // 2. Cập nhật trạng thái tất cả các reports của chủ thể này
    await this.prisma.client.report.updateMany({
      where: whereClause,
      data: {
        status: newStatus,
        adminNote: adminNote?.trim() || null,
        resolvedAt: new Date(),
      },
    });

    // 3. Xử lý logic khi ĐỒNG THUẬN (có vi phạm)
    if (decision === 'AGREE') {
      let authorId: string | null = null;
      let targetTitle = '';

      if (targetType === 'post') {
        const post = await this.prisma.client.post.findUnique({
          where: { id: targetId },
          select: { id: true, title: true, authorId: true },
        });
        if (post) {
          authorId = post.authorId;
          targetTitle = `bài viết "${post.title}"`;
          if (penalty?.deleteContent) {
            await this.prisma.client.post.delete({ where: { id: targetId } }).catch(() => {});
          }
        }
      } else if (targetType === 'comment') {
        const comment = await this.prisma.client.comment.findUnique({
          where: { id: targetId },
          select: { id: true, content: true, authorId: true },
        });
        if (comment) {
          authorId = comment.authorId;
          targetTitle = `bình luận "${comment.content.slice(0, 40)}..."`;
          if (penalty?.deleteContent) {
            await this.prisma.client.comment.delete({ where: { id: targetId } }).catch(() => {});
          }
        }
      } else if (targetType === 'user') {
        authorId = targetId;
        const user = await this.prisma.client.user.findUnique({
          where: { id: targetId },
          select: { username: true },
        });
        targetTitle = `tài khoản @${user?.username || 'người dùng'}`;
      }

      // Áp dụng hình phạt cho tác giả nếu tìm thấy
      const penaltyDetailsArr: string[] = [];

      if (authorId) {
        // Trừ Credit Points
        if (penalty?.deductCredits && penalty.deductCredits > 0) {
          await this.gamificationService.updateCreditPoints(authorId, -penalty.deductCredits);
          penaltyDetailsArr.push(`Trừ ${penalty.deductCredits} điểm Credit`);
        }

        // Khóa tài khoản (Ban)
        if (penalty?.banDuration && penalty.banDuration !== 'none') {
          let bannedUntil: Date | null = null;
          const now = new Date();

          if (penalty.banDuration === '1d') bannedUntil = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);
          else if (penalty.banDuration === '3d') bannedUntil = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
          else if (penalty.banDuration === '7d') bannedUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
          else if (penalty.banDuration === '10d') bannedUntil = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
          else if (penalty.banDuration === '30d') bannedUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
          else if (penalty.banDuration === 'permanent') bannedUntil = null;

          await this.prisma.client.user.update({
            where: { id: authorId },
            data: {
              isBanned: true,
              bannedUntil,
              banReason: adminNote || 'Vi phạm tiêu chuẩn cộng đồng',
            },
          });

          const banText = bannedUntil
            ? `Tạm khóa tài khoản đến ${bannedUntil.toLocaleDateString('vi-VN')}`
            : 'Khóa tài khoản vĩnh viễn';
          penaltyDetailsArr.push(banText);
        }

        if (penalty?.deleteContent) {
          penaltyDetailsArr.push(`Gỡ bỏ ${targetType === 'post' ? 'bài viết' : targetType === 'comment' ? 'bình luận' : 'nội dung'}`);
        }

        // Gửi thông báo cảnh cáo & kỷ luật tới tác giả
        const penaltySummary = penaltyDetailsArr.length > 0 ? ` Hình phạt áp dụng: ${penaltyDetailsArr.join(', ')}.` : '';
        await this.notificationsService.create({
          userId: authorId,
          type: 'REPORT_PENALTY',
          title: 'Thông báo xử lý vi phạm tiêu chuẩn cộng đồng',
          message: `Chủ thể ${targetTitle} của bạn đã bị Ban quản trị xử lý do vi phạm quy định cộng đồng.${penaltySummary}${adminNote ? ` Ghi chú: "${adminNote}".` : ''}`,
          senderId: adminUser.id,
          entityId: targetId,
          entityType: targetType.toUpperCase(),
        });
      }

      // Gửi thông báo cảm ơn & phản hồi tới tất cả người đã report
      const notifsForReporters = reporterIds.map((repId) => ({
        userId: repId,
        type: 'REPORT_RESOLVED',
        title: 'Báo cáo của bạn đã được xử lý',
        message: `Báo cáo của bạn về ${targetTitle} đã được Ban quản trị phê duyệt và tiến hành xử lý vi phạm. Cảm ơn bạn đã chung tay bảo vệ môi trường thảo luận tích cực tại LensMath!`,
        senderId: adminUser.id,
        entityId: targetId,
        entityType: targetType.toUpperCase(),
      }));
      await this.notificationsService.createMany(notifsForReporters);

      return {
        success: true,
        message: 'Đã duyệt đồng thuận vi phạm và áp dụng hình phạt thành công.',
        affectedReports: reports.length,
        penaltyApplied: penaltyDetailsArr,
      };
    }

    // 4. Xử lý logic khi KHÔNG ĐỒNG THUẬN (bác bỏ report)
    if (decision === 'DISAGREE') {
      let targetTitle = targetType === 'post' ? 'bài viết' : targetType === 'comment' ? 'bình luận' : 'người dùng';

      // Gửi thông báo giải thích tới tất cả người đã report
      const notifsForReporters = reporterIds.map((repId) => ({
        userId: repId,
        type: 'REPORT_DISMISSED',
        title: 'Kết quả xem xét báo cáo vi phạm',
        message: `Báo cáo của bạn về ${targetTitle} đã được Ban quản trị xem xét kỹ lưỡng và xác định nội dung không vi phạm tiêu chuẩn cộng đồng.${adminNote ? ` Giải thích từ Admin: "${adminNote}".` : ''}`,
        senderId: adminUser.id,
        entityId: targetId,
        entityType: targetType.toUpperCase(),
      }));
      await this.notificationsService.createMany(notifsForReporters);

      return {
        success: true,
        message: 'Đã bác bỏ báo cáo (không đồng thuận vi phạm) và gửi phản hồi tới người báo cáo.',
        affectedReports: reports.length,
      };
    }
  }

  /**
   * Bảng xếp hạng Top User bị report nhiều nhất (Top Reported Users Leaderboard)
   */
  async getTopReportedUsers() {
    // 1. Lấy tất cả người dùng
    const users = await this.prisma.client.user.findMany({
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        avatarUrl: true,
        creditPoints: true,
        role: true,
        isBanned: true,
        bannedUntil: true,
        banReason: true,
        createdAt: true,
        // Reports on their profile
        receivedReports: {
          select: { id: true, status: true, reason: true },
        },
        // Posts reports
        posts: {
          select: {
            id: true,
            title: true,
            reports: {
              select: { id: true, status: true, reason: true },
            },
          },
        },
        // Comments reports
        comments: {
          select: {
            id: true,
            reports: {
              select: { id: true, status: true, reason: true },
            },
          },
        },
      },
    });

    // 2. Tính toán tổng hợp số lượng report cho từng user
    const statsList = users
      .map((u) => {
        let totalReports = 0;
        let pendingReports = 0;
        let resolvedReports = 0;
        let dismissedReports = 0;

        // Từ User reports
        for (const r of u.receivedReports) {
          totalReports++;
          if (r.status === ReportStatus.PENDING) pendingReports++;
          if (r.status === ReportStatus.RESOLVED) resolvedReports++;
          if (r.status === ReportStatus.DISMISSED) dismissedReports++;
        }

        // Từ Post reports
        for (const p of u.posts) {
          for (const r of p.reports) {
            totalReports++;
            if (r.status === ReportStatus.PENDING) pendingReports++;
            if (r.status === ReportStatus.RESOLVED) resolvedReports++;
            if (r.status === ReportStatus.DISMISSED) dismissedReports++;
          }
        }

        // Từ Comment reports
        for (const c of u.comments) {
          for (const r of c.reports) {
            totalReports++;
            if (r.status === ReportStatus.PENDING) pendingReports++;
            if (r.status === ReportStatus.RESOLVED) resolvedReports++;
            if (r.status === ReportStatus.DISMISSED) dismissedReports++;
          }
        }

        return {
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          email: u.email,
          avatarUrl: u.avatarUrl,
          creditPoints: u.creditPoints,
          role: u.role,
          isBanned: u.isBanned,
          bannedUntil: u.bannedUntil,
          banReason: u.banReason,
          createdAt: u.createdAt,
          totalReports,
          pendingReports,
          resolvedReports,
          dismissedReports,
          postCount: u.posts.length,
          commentCount: u.comments.length,
        };
      })
      .filter((u) => u.totalReports > 0) // Chỉ hiển thị user có ít nhất 1 report
      .sort((a, b) => b.totalReports - a.totalReports || b.resolvedReports - a.resolvedReports);

    return statsList;
  }

  /**
   * Xử lý phạt hoặc gỡ phạt trực tiếp cho user từ trang Admin
   */
  async handleUserPenalty(dto: UserPenaltyDto, adminUser: any) {
    const user = await this.prisma.client.user.findUnique({
      where: { id: dto.userId },
    });
    if (!user) throw new NotFoundException('Người dùng không tồn tại.');

    if (dto.action === 'UNBAN') {
      await this.prisma.client.user.update({
        where: { id: dto.userId },
        data: { isBanned: false, bannedUntil: null, banReason: null },
      });
      await this.notificationsService.create({
        userId: dto.userId,
        type: 'ACCOUNT_UNBANNED',
        title: 'Tài khoản đã được mở khóa',
        message: 'Tài khoản của bạn đã được Ban quản trị mở khóa. Chúc bạn có những trải nghiệm tốt đẹp tại LensMath!',
        senderId: adminUser.id,
      });
      return { success: true, message: 'Đã mở khóa tài khoản thành công.' };
    }

    if (dto.action === 'BAN') {
      let bannedUntil: Date | null = null;
      const now = new Date();
      if (dto.banDuration === '1d') bannedUntil = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);
      else if (dto.banDuration === '3d') bannedUntil = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      else if (dto.banDuration === '7d') bannedUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      else if (dto.banDuration === '10d') bannedUntil = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
      else if (dto.banDuration === '30d') bannedUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      else if (dto.banDuration === 'permanent') bannedUntil = null;

      await this.prisma.client.user.update({
        where: { id: dto.userId },
        data: {
          isBanned: true,
          bannedUntil,
          banReason: dto.reason || 'Vi phạm tiêu chuẩn cộng đồng',
        },
      });

      await this.notificationsService.create({
        userId: dto.userId,
        type: 'ACCOUNT_BANNED',
        title: 'Tài khoản của bạn đã bị khóa',
        message: `Tài khoản của bạn đã bị khóa ${bannedUntil ? 'đến ' + bannedUntil.toLocaleDateString('vi-VN') : 'vĩnh viễn'}. Lý do: ${dto.reason || 'Vi phạm tiêu chuẩn cộng đồng'}.`,
        senderId: adminUser.id,
      });

      return { success: true, message: 'Đã khóa tài khoản người dùng thành công.' };
    }

    if (dto.action === 'ADJUST_CREDITS' && typeof dto.creditPointsDiff === 'number') {
      await this.gamificationService.updateCreditPoints(dto.userId, dto.creditPointsDiff);
      await this.notificationsService.create({
        userId: dto.userId,
        type: 'CREDIT_ADJUSTED',
        title: 'Cập nhật điểm uy tín (Credit Points)',
        message: `Điểm uy tín của bạn đã được Ban quản trị điều chỉnh ${dto.creditPointsDiff >= 0 ? '+' : ''}${dto.creditPointsDiff} điểm.${dto.reason ? ' Lý do: ' + dto.reason : ''}`,
        senderId: adminUser.id,
      });
      return { success: true, message: 'Đã cập nhật điểm uy tín thành công.' };
    }

    throw new BadRequestException('Hành động không hợp lệ.');
  }
}
