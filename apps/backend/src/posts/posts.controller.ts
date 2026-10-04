import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Req,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { Throttle } from '@nestjs/throttler';
import { UserRole } from '@lensmath/db';
import type { AuthenticatedRequest, OptionalAuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';

@Controller('posts')
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Throttle({ default: { limit: 5, ttl: 60000 } }) // max 5 post creations per minute
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() createPostDto: CreatePostDto) {
    const userId = req.user.id;
    return this.postsService.create(userId, createPostDto);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } }) // max 10 uploads per minute
  @UseGuards(JwtAuthGuard)
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn tệp tin cần tải lên');
    }
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Chỉ cho phép tải lên tệp tin hình ảnh');
    }
    if (file.size > 3 * 1024 * 1024) {
      throw new BadRequestException('Kích thước ảnh tối đa là 3MB');
    }
    const url = await this.cloudinaryService.uploadFile(file);
    return { url };
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  findAll(
    @Req() req: OptionalAuthenticatedRequest,
    @Query('tag') tag?: string,
    @Query('tags') tags?: string,
    @Query('authorId') authorId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('sortBy') sortBy?: 'date' | 'views' | 'comments',
  ) {
    const currentUserId = req?.user?.id;
    const currentUserRole = req?.user?.role;
    return this.postsService.findAll(
      { tag, tags, authorId, status, search, page, limit, sortBy },
      currentUserId,
      currentUserRole,
    );
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get(':idOrSlug')
  findOne(@Param('idOrSlug') idOrSlug: string, @Req() req: OptionalAuthenticatedRequest) {
    const currentUserId = req?.user?.id;
    const currentUserRole = req?.user?.role;
    return this.postsService.findOne(idOrSlug, currentUserId, currentUserRole);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @UseGuards(OptionalJwtAuthGuard)
  @Post(':id/view')
  registerView(@Param('id') id: string, @Req() req: OptionalAuthenticatedRequest) {
    const clientId = req.user?.id || req.ip || (req.headers ? (req.headers['x-forwarded-for'] as string) : '') || 'guest';
    return this.postsService.registerView(id, clientId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() updatePostDto: UpdatePostDto,
  ) {
    const userId = req.user.id;
    const userRole = req.user.role || UserRole.MEMBER;
    return this.postsService.update(id, userId, userRole, updatePostDto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.role || UserRole.MEMBER;
    return this.postsService.remove(id, userId, userRole);
  }
}
