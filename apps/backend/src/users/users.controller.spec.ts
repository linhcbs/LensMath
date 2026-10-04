import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { AuthService } from '../auth/auth.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('UsersController', () => {
  let controller: UsersController;
  let prisma: any;
  let usersService: any;
  let cloudinaryService: any;
  let authService: any;

  beforeEach(async () => {
    prisma = {
      client: {
        user: {
          findMany: jest.fn(),
          findUnique: jest.fn(),
        },
      },
    };

    usersService = {
      update: jest.fn(),
    };

    cloudinaryService = {
      uploadFile: jest.fn(),
    };

    authService = {
      changePassword: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: PrismaService, useValue: prisma },
        { provide: UsersService, useValue: usersService },
        { provide: CloudinaryService, useValue: cloudinaryService },
        { provide: AuthService, useValue: authService },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getLeaderboard', () => {
    it('should return top 10 users sorted by creditPoints', async () => {
      const leaderboard = [
        { id: 'u1', username: 'top1', creditPoints: 100 },
        { id: 'u2', username: 'top2', creditPoints: 80 },
      ];
      prisma.client.user.findMany.mockResolvedValue(leaderboard);

      const result = await controller.getLeaderboard();

      expect(prisma.client.user.findMany).toHaveBeenCalledWith({
        where: { creditPoints: { gt: 0 }, isBanned: false },
        orderBy: { creditPoints: 'desc' },
        take: 10,
        select: expect.any(Object),
      });
      expect(result).toEqual(leaderboard);
    });
  });

  describe('getUserProfile', () => {
    it('should throw NotFoundException if user does not exist', async () => {
      prisma.client.user.findUnique.mockResolvedValue(null);

      await expect(controller.getUserProfile('non-existent')).rejects.toThrow(NotFoundException);
    });

    it('should return user profile by username', async () => {
      const mockProfile = {
        id: 'u1',
        username: 'einstein',
        displayName: 'Albert',
        creditPoints: 50,
        badges: [],
        posts: [],
      };
      prisma.client.user.findUnique.mockResolvedValue(mockProfile);

      const result = await controller.getUserProfile('einstein');

      expect(prisma.client.user.findUnique).toHaveBeenCalledWith({
        where: { username: 'einstein' },
        select: expect.any(Object),
      });
      expect(result).toEqual(mockProfile);
    });
  });

  describe('updateMe', () => {
    it('should update and format profile data', async () => {
      const req = { user: { id: 'u1' } };
      const body = { displayName: '  New Name  ', bio: '  My Bio  ' };
      const updatedUser = {
        id: 'u1',
        username: 'user1',
        displayName: 'New Name',
        avatarUrl: null,
        bio: 'My Bio',
        creditPoints: 10,
        role: 'MEMBER',
        email: 'user1@example.com',
        isEmailVerified: true,
        createdAt: new Date(),
      };
      usersService.update.mockResolvedValue(updatedUser);

      const result = await controller.updateMe(req, body);

      expect(usersService.update).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: {
          displayName: 'New Name',
          bio: 'My Bio',
        },
      });
      expect(result.displayName).toBe('New Name');
      expect(result.bio).toBe('My Bio');
    });
  });

  describe('updateAvatar', () => {
    it('should throw BadRequestException if file is missing', async () => {
      const req = { user: { id: 'u1' } };
      await expect(controller.updateAvatar(req, null as any)).rejects.toThrow(BadRequestException);
    });

    it('should upload avatar and update user record', async () => {
      const req = { user: { id: 'u1' } };
      const mockFile = { originalname: 'avatar.png', buffer: Buffer.from('abc') } as Express.Multer.File;
      cloudinaryService.uploadFile.mockResolvedValue('https://cloud.com/avatar.png');
      usersService.update.mockResolvedValue({ avatarUrl: 'https://cloud.com/avatar.png' });

      const result = await controller.updateAvatar(req, mockFile);

      expect(cloudinaryService.uploadFile).toHaveBeenCalledWith(mockFile, 'lensmath/avatars');
      expect(usersService.update).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: { avatarUrl: 'https://cloud.com/avatar.png' },
      });
      expect(result).toEqual({ avatarUrl: 'https://cloud.com/avatar.png' });
    });
  });

  describe('changePassword', () => {
    it('should delegate password change to authService', async () => {
      const req = { user: { id: 'u1', sub: 'u1' } };
      authService.changePassword.mockResolvedValue({ message: 'Success' });

      const result = await controller.changePassword(req, {
        currentPassword: 'old',
        newPassword: 'new123456',
      });

      expect(authService.changePassword).toHaveBeenCalledWith('u1', 'old', 'new123456');
      expect(result).toEqual({ message: 'Success' });
    });
  });
});
