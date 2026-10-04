import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      client: {
        notification: {
          create: jest.fn(),
          createMany: jest.fn(),
          findMany: jest.fn(),
          count: jest.fn(),
          updateMany: jest.fn(),
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a notification in database', async () => {
      const dto = {
        userId: 'u1',
        type: 'TEST_TYPE',
        title: 'Title',
        message: 'Message',
        senderId: 's1',
        entityId: 'e1',
        entityType: 'POST',
      };
      prisma.client.notification.create.mockResolvedValue({ id: 'n1', ...dto });

      const result = await service.create(dto);

      expect(prisma.client.notification.create).toHaveBeenCalledWith({
        data: dto,
      });
      expect(result).toHaveProperty('id', 'n1');
    });
  });

  describe('createMany', () => {
    it('should return empty array if items is empty', async () => {
      const result = await service.createMany([]);
      expect(result).toEqual([]);
      expect(prisma.client.notification.createMany).not.toHaveBeenCalled();
    });

    it('should create multiple notifications', async () => {
      const items = [
        { userId: 'u1', type: 'T1', title: 'Tit 1', message: 'Msg 1' },
        { userId: 'u2', type: 'T2', title: 'Tit 2', message: 'Msg 2' },
      ];
      prisma.client.notification.createMany.mockResolvedValue({ count: 2 });

      const result = await service.createMany(items);

      expect(prisma.client.notification.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          expect.objectContaining({ userId: 'u1', type: 'T1' }),
          expect.objectContaining({ userId: 'u2', type: 'T2' }),
        ]),
      });
      expect(result).toEqual({ count: 2 });
    });
  });

  describe('findForUser', () => {
    it('should return notifications list and unread count', async () => {
      const notifications = [{ id: 'n1', isRead: false }, { id: 'n2', isRead: true }];
      prisma.client.notification.findMany.mockResolvedValue(notifications);
      prisma.client.notification.count.mockResolvedValue(1);

      const result = await service.findForUser('u1', 20);

      expect(prisma.client.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'u1' },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: expect.any(Object),
      });
      expect(prisma.client.notification.count).toHaveBeenCalledWith({
        where: { userId: 'u1', isRead: false },
      });
      expect(result).toEqual({ notifications, unreadCount: 1 });
    });
  });

  describe('markAsRead', () => {
    it('should mark a specific notification as read', async () => {
      prisma.client.notification.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.markAsRead('n1', 'u1');

      expect(prisma.client.notification.updateMany).toHaveBeenCalledWith({
        where: { id: 'n1', userId: 'u1' },
        data: { isRead: true },
      });
      expect(result).toEqual({ count: 1 });
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all unread notifications of user as read', async () => {
      prisma.client.notification.updateMany.mockResolvedValue({ count: 5 });

      const result = await service.markAllAsRead('u1');

      expect(prisma.client.notification.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u1', isRead: false },
        data: { isRead: true },
      });
      expect(result).toEqual({ count: 5 });
    });
  });
});
