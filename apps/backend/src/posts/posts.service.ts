import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { PostStatus, UserRole } from '@lensmath/db';
import { NotificationsService } from '../notifications/notifications.service';

const VIEW_MILESTONES = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];

@Injectable()
export class PostsService {
  // In-memory cache to prevent view count spam: key = `${clientId}_${postId}`, value = timestamp
  private viewCache = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private generateSlug(title: string): string {
    let slug = title.toLowerCase();
    slug = slug.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    slug = slug.replace(/[đĐ]/g, 'd');
    slug = slug.replace(/[^a-z0-9\s-]/g, '');
    slug = slug.replace(/[\s-]+/g, '-');
    slug = slug.replace(/^-+|-+$/g, '');
    const suffix = Math.random().toString(36).substring(2, 7);
    return `${slug}-${suffix}`;
  }

  // Common include object for post queries
  private get postInclude() {
    return {
      tags: true,
      author: {
        select: { id: true, username: true, avatarUrl: true, role: true },
      },
      _count: { select: { comments: true } },
    };
  }

  async create(authorId: string, createPostDto: CreatePostDto) {
    const { title, content, coverImageUrl, mediaUrls, status, tags, locale } = createPostDto;

    if (mediaUrls && mediaUrls.length > 6) {
      throw new BadRequestException('Mỗi bài viết chỉ được phép tối đa 6 ảnh trong nội dung (và 1 ảnh bìa)');
    }

    const slug = this.generateSlug(title);

    const tagConnectOrCreate = tags?.map(tagName => {
      const normalizedTag = tagName.trim().toLowerCase().replace(/^#/, '');
      return {
        where: { name: normalizedTag },
        create: { name: normalizedTag },
      };
    }) || [];

    return this.prisma.client.post.create({
      data: {
        title,
        slug,
        content,
        coverImageUrl,
        mediaUrls: mediaUrls || [],
        status: status || PostStatus.DRAFT,
        locale: locale || 'vi',
        authorId,
        tags: { connectOrCreate: tagConnectOrCreate },
      },
      include: this.postInclude,
    });
  }

  async findAll(query: {
    tag?: string | string[];
    tags?: string | string[];
    authorId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: 'date' | 'views' | 'comments';
  }) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: any = {};

    // Support multi-tag filtering (from either query.tag or query.tags, comma-separated or array)
    const rawTagsParam = query.tags || query.tag;
    let tagList: string[] = [];
    if (Array.isArray(rawTagsParam)) {
      tagList = rawTagsParam.flatMap(t => t.split(','));
    } else if (typeof rawTagsParam === 'string' && rawTagsParam.trim()) {
      tagList = rawTagsParam.split(',');
    }

    tagList = tagList.map(t => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);

    if (tagList.length > 0) {
      where.tags = {
        some: {
          name: { in: tagList },
        },
      };
    }

    if (query.authorId) {
      where.authorId = query.authorId;
    }

    if (query.status) {
      where.status = query.status as PostStatus;
    } else if (!query.authorId) {
      // Public listing: only show published posts when no author filter
      where.status = PostStatus.PUBLISHED;
    }

    if (query.search) {
      const cleanSearch = query.search.trim();
      where.OR = [
        { title: { contains: cleanSearch, mode: 'insensitive' } },
        { content: { contains: cleanSearch, mode: 'insensitive' } },
      ];
    }

    // Build orderBy based on sortBy
    let orderBy: any;
    switch (query.sortBy) {
      case 'views':
        orderBy = { viewCount: 'desc' };
        break;
      case 'comments':
        orderBy = { comments: { _count: 'desc' } };
        break;
      case 'date':
      default:
        orderBy = { createdAt: 'desc' };
    }

    const [total, posts] = await Promise.all([
      this.prisma.client.post.count({ where }),
      this.prisma.client.post.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: this.postInclude,
      }),
    ]);

    return {
      posts,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(idOrSlug: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);

    const post = await this.prisma.client.post.findFirst({
      where: isUuid ? { id: idOrSlug } : { slug: idOrSlug },
      include: {
        tags: true,
        author: { select: { id: true, username: true, avatarUrl: true, bio: true } },
        _count: { select: { comments: true } },
      },
    });

    if (!post) throw new NotFoundException('Không tìm thấy bài viết');

    return post;
  }

  /**
   * Register a view for a post.
   * View is counted only once per user/IP per post within 3 hours (10,800,000 ms).
   */
  async registerView(postId: string, clientId: string) {
    const post = await this.prisma.client.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Không tìm thấy bài viết');

    const cacheKey = `${clientId}_${postId}`;
    const now = Date.now();
    const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

    const lastViewed = this.viewCache.get(cacheKey);

    if (lastViewed && now - lastViewed < THREE_HOURS_MS) {
      return { incremented: false, viewCount: post.viewCount };
    }

    // Update cache timestamp
    this.viewCache.set(cacheKey, now);

    // Periodically clean cache if it grows too large (> 10,000 entries)
    if (this.viewCache.size > 10000) {
      for (const [k, v] of this.viewCache.entries()) {
        if (now - v >= THREE_HOURS_MS) {
          this.viewCache.delete(k);
        }
      }
    }

    // Increment view count in database
    const updatedPost = await this.prisma.client.post.update({
      where: { id: postId },
      data: { viewCount: { increment: 1 } },
      select: { id: true, title: true, slug: true, viewCount: true, authorId: true },
    });

    // Check if view count reached a milestone
    if (VIEW_MILESTONES.includes(updatedPost.viewCount)) {
      this.notificationsService.create({
        userId: updatedPost.authorId,
        type: 'POST_VIEWS_MILESTONE',
        title: 'Cột mốc lượt xem bài viết! 🎉',
        message: `Chúc mừng! Bài viết "${updatedPost.title}" của bạn vừa đạt mốc ${updatedPost.viewCount.toLocaleString('vi-VN')} lượt xem.`,
        entityId: updatedPost.slug,
        entityType: 'POST',
      }).catch(() => {});
    }

    return { incremented: true, viewCount: updatedPost.viewCount };
  }

  async update(postId: string, userId: string, userRole: UserRole, updatePostDto: UpdatePostDto) {
    const post = await this.prisma.client.post.findUnique({ where: { id: postId } });

    if (!post) throw new NotFoundException('Không tìm thấy bài viết');

    if (post.authorId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Bạn không có quyền chỉnh sửa bài viết này');
    }

    const { title, content, coverImageUrl, mediaUrls, status, tags, locale } = updatePostDto;

    if (mediaUrls && mediaUrls.length > 6) {
      throw new BadRequestException('Mỗi bài viết chỉ được phép tối đa 6 ảnh trong nội dung (và 1 ảnh bìa)');
    }

    const updateData: any = { content, coverImageUrl, mediaUrls, status, locale };

    if (title && title !== post.title) {
      updateData.title = title;
      updateData.slug = this.generateSlug(title);
    }

    if (tags) {
      updateData.tags = { set: [] };
      const tagConnectOrCreate = tags.map(tagName => {
        const normalizedTag = tagName.trim().toLowerCase().replace(/^#/, '');
        return { where: { name: normalizedTag }, create: { name: normalizedTag } };
      });
      updateData.tags.connectOrCreate = tagConnectOrCreate;
    }

    return this.prisma.client.post.update({
      where: { id: postId },
      data: updateData,
      include: this.postInclude,
    });
  }

  async remove(postId: string, userId: string, userRole: UserRole) {
    const post = await this.prisma.client.post.findUnique({ where: { id: postId } });

    if (!post) throw new NotFoundException('Không tìm thấy bài viết');

    if (post.authorId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Bạn không có quyền xoá bài viết này');
    }

    await this.prisma.client.post.delete({ where: { id: postId } });
    return { message: 'Xoá bài viết thành công' };
  }
}
