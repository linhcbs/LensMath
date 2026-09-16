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

@Controller('posts')
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Req() req: any, @Body() createPostDto: CreatePostDto) {
    const userId = req.user.id || req.user.sub;
    return this.postsService.create(userId, createPostDto);
  }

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

  @Get()
  findAll(
    @Query('tag') tag?: string,
    @Query('tags') tags?: string,
    @Query('authorId') authorId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('sortBy') sortBy?: 'date' | 'views' | 'comments',
  ) {
    return this.postsService.findAll({ tag, tags, authorId, status, search, page, limit, sortBy });
  }

  @Get(':idOrSlug')
  findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.postsService.findOne(idOrSlug);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Post(':id/view')
  registerView(@Param('id') id: string, @Req() req: any) {
    const clientId = req.user?.id || req.user?.sub || req.ip || req.headers['x-forwarded-for'] || 'guest';
    return this.postsService.registerView(id, clientId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Req() req: any,
    @Body() updatePostDto: UpdatePostDto,
  ) {
    const userId = req.user.id || req.user.sub;
    const userRole = req.user.role;
    return this.postsService.update(id, userId, userRole, updatePostDto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    const userId = req.user.id || req.user.sub;
    const userRole = req.user.role;
    return this.postsService.remove(id, userId, userRole);
  }
}
