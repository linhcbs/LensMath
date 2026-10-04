import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Req,
  UseGuards,
  NotFoundException,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthService } from '../auth/auth.service';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';

import { UpdateProfileDto, ChangePasswordDto } from './dto/user.dto';

@Controller('users')
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly authService: AuthService,
  ) {}

  // ─── Public: Leaderboard (creditPoints > 0) ─────────────────────────────────
  @Get('leaderboard')
  async getLeaderboard() {
    return this.prisma.client.user.findMany({
      where: {
        creditPoints: { gt: 0 },
        isBanned: false,
      },
      orderBy: { creditPoints: 'desc' },
      take: 10,
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        creditPoints: true,
        role: true,
        createdAt: true,
        _count: {
          select: { posts: { where: { status: 'PUBLISHED' } }, comments: true },
        },
      },
    });
  }

  // ─── Public: Get user profile by username ────────────────────────────────────
  @Get(':username')
  async getUserProfile(@Param('username') username: string) {
    const user = await this.prisma.client.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        creditPoints: true,
        role: true,
        createdAt: true,
        isEmailVerified: true,
        badges: {
          include: {
            badge: true,
          }
        },
        posts: {
          where: { status: 'PUBLISHED' },
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            title: true,
            slug: true,
            createdAt: true,
            viewCount: true,
            _count: { select: { comments: true } }
          }
        },
        questions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            title: true,
            slug: true,
            createdAt: true,
            _count: { select: { answers: true } }
          }
        },
        answers: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            content: true,
            isSolved: true,
            createdAt: true,
            question: {
              select: {
                id: true,
                title: true,
                slug: true
              }
            }
          }
        }
      },
    });

    if (!user) {
      throw new NotFoundException('Người dùng không tồn tại');
    }

    return user;
  }

  // ─── Private: Update current user's profile ───────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Patch('me')
  async updateMe(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateProfileDto,
  ) {
    const userId = req.user.id;
    const updated = await this.usersService.update({
      where: { id: userId },
      data: {
        displayName: body.displayName !== undefined ? (body.displayName.trim() || null) : undefined,
        bio: body.bio !== undefined ? (body.bio.trim() || null) : undefined,
      },
    });
    return {
      id: updated.id,
      username: updated.username,
      displayName: updated.displayName,
      avatarUrl: updated.avatarUrl,
      bio: updated.bio,
      creditPoints: updated.creditPoints,
      role: updated.role,
      email: updated.email,
      isEmailVerified: updated.isEmailVerified,
      createdAt: updated.createdAt,
    };
  }

  // ─── Private: Upload avatar ───────────────────────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Patch('me/avatar')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 3 * 1024 * 1024 }, // 3MB
    fileFilter: (_req, file, cb) => {
      if (!file.mimetype.startsWith('image/')) {
        return cb(new BadRequestException('Chỉ cho phép upload ảnh.'), false);
      }
      cb(null, true);
    },
  }))
  async updateAvatar(@Req() req: AuthenticatedRequest, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Chưa có file được upload.');
    const userId = req.user.id;
    const avatarUrl = await this.cloudinaryService.uploadFile(file, 'lensmath/avatars');
    const updated = await this.usersService.update({
      where: { id: userId },
      data: { avatarUrl },
    });
    return { avatarUrl: updated.avatarUrl };
  }

  // ─── Private: Change password ─────────────────────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Patch('me/password')
  async changePassword(
    @Req() req: AuthenticatedRequest,
    @Body() body: ChangePasswordDto,
  ) {
    const userId = req.user.id;
    return this.authService.changePassword(userId, body.currentPassword, body.newPassword);
  }
}
