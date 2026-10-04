import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UserRole } from '@lensmath/db';
import { GamificationService } from '../users/gamification.service';
import { NotificationsService } from '../notifications/notifications.service';
import { stripAllHtml } from '../common/sanitize';

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamificationService: GamificationService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // ── List comments for a post (top-level only, replies nested) ──────────────
  async findByPost(postId: string, currentUserId?: string) {
    // Fetch all comments for this post in one query, then build tree in memory
    const allComments = await this.prisma.client.comment.findMany({
      where: { postId },
      orderBy: { createdAt: 'asc' },
      include: {
        author: {
          select: { id: true, username: true, avatarUrl: true, creditPoints: true },
        },
        votes: {
          select: { userId: true, value: true },
        },
      },
    });

    // Attach vote metadata and build tree
    const withMeta = allComments.map((c) => {
      const upvotes = c.votes.filter((v) => v.value === 1).length;
      const downvotes = c.votes.filter((v) => v.value === -1).length;
      const myVote = currentUserId
        ? (c.votes.find((v) => v.userId === currentUserId)?.value ?? null)
        : null;
      return { ...c, upvotes, downvotes, myVote, replies: [] as any[] };
    });

    // Build tree: top-level comments + their children
    const map = new Map(withMeta.map((c) => [c.id, c]));
    const roots: typeof withMeta = [];

    for (const c of withMeta) {
      if (c.parentCommentId) {
        const parent = map.get(c.parentCommentId);
        if (parent) parent.replies.push(c);
      } else {
        roots.push(c);
      }
    }

    return roots;
  }

  // ── Create a comment ───────────────────────────────────────────────────────
  async create(authorId: string, dto: CreateCommentDto) {
    if (!dto.postId) {
      throw new BadRequestException('postId is required');
    }

    // Validate post exists
    const post = await this.prisma.client.post.findUnique({
      where: { id: dto.postId },
    });
    if (!post) throw new NotFoundException('Bài viết không tồn tại');

    let parentAuthorId: string | null = null;
    // Validate parent exists (if threaded)
    if (dto.parentCommentId) {
      const parent = await this.prisma.client.comment.findUnique({
        where: { id: dto.parentCommentId },
        select: { id: true, authorId: true, postId: true },
      });
      if (!parent) throw new NotFoundException('Comment cha không tồn tại');
      if (parent.postId !== dto.postId) {
        throw new BadRequestException('Comment cha không thuộc bài viết này');
      }
      parentAuthorId = parent.authorId;
    }

    const cleanContent = stripAllHtml(dto.content);

    const newComment = await this.prisma.client.comment.create({
      data: {
        content: cleanContent,
        authorId,
        postId: dto.postId,
        parentCommentId: dto.parentCommentId ?? null,
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true, creditPoints: true } },
      },
    });

    const commenterName = newComment.author.displayName || newComment.author.username;

    // If this is a reply to another comment -> notify parent comment author
    if (parentAuthorId && parentAuthorId !== authorId) {
      this.notificationsService.create({
        userId: parentAuthorId,
        type: 'REPLY_COMMENT',
        title: 'Phản hồi mới về bình luận của bạn 💬',
        message: `${commenterName} đã trả lời bình luận của bạn trong bài viết "${post.title}".`,
        senderId: authorId,
        entityId: post.slug,
        entityType: 'POST',
      }).catch(() => {});
    } 
    // If top-level comment -> notify post author
    else if (!parentAuthorId && post.authorId !== authorId) {
      this.notificationsService.create({
        userId: post.authorId,
        type: 'NEW_COMMENT',
        title: 'Bình luận mới về bài viết của bạn 📝',
        message: `${commenterName} đã bình luận về bài viết "${post.title}".`,
        senderId: authorId,
        entityId: post.slug,
        entityType: 'POST',
      }).catch(() => {});
    }

    return newComment;
  }

  // ── Delete a comment ───────────────────────────────────────────────────────
  async remove(commentId: string, userId: string, userRole: UserRole) {
    const comment = await this.prisma.client.comment.findUnique({
      where: { id: commentId },
    });
    if (!comment) throw new NotFoundException('Comment không tồn tại');
    if (comment.authorId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Bạn không có quyền xoá comment này');
    }
    return this.prisma.client.comment.delete({ where: { id: commentId } });
  }

  // ── Vote on a comment ──────────────────────────────────────────────────────
  async vote(commentId: string, userId: string, value: 1 | -1) {
    const comment = await this.prisma.client.comment.findUnique({
      where: { id: commentId },
      include: {
        post: { select: { title: true, slug: true } },
      },
    });
    if (!comment) throw new NotFoundException('Comment không tồn tại');

    const existing = await this.prisma.client.vote.findUnique({
      where: { userId_commentId: { userId, commentId } },
    });

    if (existing) {
      if (existing.value === value) {
        // Toggle off — remove vote
        await this.prisma.client.vote.delete({ where: { id: existing.id } });
        const diff = value === 1 ? -10 : 2;
        await this.gamificationService.updateCreditPoints(comment.authorId, diff);
        return { voted: false, value: null };
      }
      // Change vote direction
      await this.prisma.client.vote.update({
        where: { id: existing.id },
        data: { value },
      });
      const diff = value === 1 ? 12 : -12;
      await this.gamificationService.updateCreditPoints(comment.authorId, diff);

      // Send notification on vote change (if not voting on own comment)
      if (comment.authorId !== userId) {
        this.sendVoteNotification(comment.authorId, userId, value, comment.post?.title, comment.post?.slug);
      }
      return { voted: true, value };
    }

    await this.prisma.client.vote.create({
      data: { userId, commentId, value },
    });
    const diff = value === 1 ? 10 : -2;
    await this.gamificationService.updateCreditPoints(comment.authorId, diff);

    // Send notification on new vote (if not voting on own comment)
    if (comment.authorId !== userId) {
      this.sendVoteNotification(comment.authorId, userId, value, comment.post?.title, comment.post?.slug);
    }

    return { voted: true, value };
  }

  private async sendVoteNotification(
    targetUserId: string,
    voterId: string,
    value: 1 | -1,
    postTitle?: string,
    postSlug?: string,
  ) {
    try {
      const voter = await this.prisma.client.user.findUnique({
        where: { id: voterId },
        select: { username: true, displayName: true },
      });
      const voterName = voter?.displayName || voter?.username || 'Một thành viên';
      const articleName = postTitle ? ` trong bài viết "${postTitle}"` : '';

      if (value === 1) {
        await this.notificationsService.create({
          userId: targetUserId,
          type: 'VOTE_COMMENT',
          title: 'Bình luận được thích (+10 credit) 👍',
          message: `${voterName} đã thích bình luận của bạn${articleName}. Bạn nhận được +10 điểm credit!`,
          senderId: voterId,
          entityId: postSlug || undefined,
          entityType: 'POST',
        });
      } else {
        await this.notificationsService.create({
          userId: targetUserId,
          type: 'VOTE_COMMENT',
          title: 'Bình luận nhận phản hồi (-2 credit) 👎',
          message: `${voterName} đã không thích bình luận của bạn${articleName}.`,
          senderId: voterId,
          entityId: postSlug || undefined,
          entityType: 'POST',
        });
      }
    } catch {}
  }
}
