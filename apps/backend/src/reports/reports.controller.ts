import {
  Controller,
  Post,
  Body,
  Get,
  Put,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CreateReportDto, ResolveReportDto, UserPenaltyDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '@lensmath/db';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  /**
   * User gửi báo cáo vi phạm (Post, Comment, User)
   */
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // max 5 reports per minute
  @Post()
  @UseGuards(JwtAuthGuard)
  async createReport(@Body() dto: CreateReportDto, @Request() req: AuthenticatedRequest) {
    const reporterId = req.user.id;
    return this.reportsService.create({
      ...dto,
      reporterId,
    });
  }

  /**
   * Admin: Lấy danh sách reports gom nhóm theo Chủ thể (Target Entity)
   */
  @Get('grouped')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getGroupedReports(
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('search') search?: string,
  ) {
    return this.reportsService.getGroupedReports({ status, type, search });
  }

  /**
   * Admin: Bảng xếp hạng Top User bị report nhiều nhất
   */
  @Get('top-users')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getTopReportedUsers() {
    return this.reportsService.getTopReportedUsers();
  }

  /**
   * Admin: Duyệt xử lý báo cáo (Đồng thuận vi phạm hoặc Bác bỏ)
   */
  @Post('resolve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async resolveReports(@Body() dto: ResolveReportDto, @Request() req: AuthenticatedRequest) {
    return this.reportsService.resolveReports(dto, req.user);
  }

  /**
   * Admin: Khóa/Mở khóa hoặc điều chỉnh điểm uy tín của User trực tiếp
   */
  @Post('user-penalty')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async handleUserPenalty(@Body() dto: UserPenaltyDto, @Request() req: AuthenticatedRequest) {
    return this.reportsService.handleUserPenalty(dto, req.user);
  }
}
