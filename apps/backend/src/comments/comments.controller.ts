import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  ParseIntPipe,
} from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';

@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  /** GET /comments?postId=xxx  — fetch threaded comments for a post */
  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  findByPost(
    @Query('postId') postId: string,
    @Req() req: any,
  ) {
    const currentUserId: string | undefined = req.user?.id ?? req.user?.sub;
    return this.commentsService.findByPost(postId, currentUserId);
  }

  /** POST /comments  — create a new comment (auth required) */
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Req() req: any, @Body() dto: CreateCommentDto) {
    const userId = req.user.id || req.user.sub;
    return this.commentsService.create(userId, dto);
  }

  /** DELETE /comments/:id  — delete own comment */
  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    const userId = req.user.id || req.user.sub;
    const userRole = req.user.role;
    return this.commentsService.remove(id, userId, userRole);
  }

  /** POST /comments/:id/vote  — upvote (+1) or downvote (-1) */
  @UseGuards(JwtAuthGuard)
  @Post(':id/vote')
  vote(
    @Param('id') id: string,
    @Req() req: any,
    @Body('value', ParseIntPipe) value: 1 | -1,
  ) {
    const userId = req.user.id || req.user.sub;
    return this.commentsService.vote(id, userId, value);
  }
}
