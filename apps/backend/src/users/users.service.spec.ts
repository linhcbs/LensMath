import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      client: {
        user: {
          findUnique: jest.fn(),
          create: jest.fn(),
          update: jest.fn(),
          findMany: jest.fn(),
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should find user by unique field', async () => {
      const mockUser = { id: 'u1', email: 'test@example.com' };
      prisma.client.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findOne({ email: 'test@example.com' });

      expect(prisma.client.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });
      expect(result).toEqual(mockUser);
    });
  });

  describe('create', () => {
    it('should create user in database', async () => {
      const createData: any = {
        email: 'new@example.com',
        username: 'newuser',
        passwordHash: 'hash',
      };
      const createdUser = { id: 'u2', ...createData };
      prisma.client.user.create.mockResolvedValue(createdUser);

      const result = await service.create(createData);

      expect(prisma.client.user.create).toHaveBeenCalledWith({ data: createData });
      expect(result).toEqual(createdUser);
    });
  });

  describe('update', () => {
    it('should update user fields in database', async () => {
      const updateParams: any = {
        where: { id: 'u1' },
        data: { displayName: 'Updated Name' },
      };
      const updatedUser = { id: 'u1', displayName: 'Updated Name' };
      prisma.client.user.update.mockResolvedValue(updatedUser);

      const result = await service.update(updateParams);

      expect(prisma.client.user.update).toHaveBeenCalledWith(updateParams);
      expect(result).toEqual(updatedUser);
    });
  });
});
