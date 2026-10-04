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
} from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CreateCommentDto, VoteCommentDto } from './dto/create-comment.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { Throttle } from '@nestjs/throttler';
import { UserRole } from '@lensmath/db';
import type { AuthenticatedRequest, OptionalAuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';

@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  /** GET /comments?postId=xxx  — fetch threaded comments for a post */
  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  findByPost(
    @Query('postId') postId: string,
    @Req() req: OptionalAuthenticatedRequest,
  ) {
    const currentUserId: string | undefined = req.user?.id || req.user?.sub;
    return this.commentsService.findByPost(postId, currentUserId);
  }

  /** POST /comments  — create a new comment (auth required) */
  @Throttle({ default: { limit: 15, ttl: 60000 } }) // max 15 comments per minute
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateCommentDto) {
    const userId = req.user.id;
    return this.commentsService.create(userId, dto);
  }

  /** DELETE /comments/:id  — delete own comment */
  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.role || UserRole.MEMBER;
    return this.commentsService.remove(id, userId, userRole);
  }

  /** POST /comments/:id/vote  — upvote (+1) or downvote (-1) */
  @Throttle({ default: { limit: 30, ttl: 60000 } }) // max 30 votes per minute
  @UseGuards(JwtAuthGuard)
  @Post(':id/vote')
  vote(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: VoteCommentDto,
  ) {
    const userId = req.user.id;
    return this.commentsService.vote(id, userId, dto.value);
  }
}
