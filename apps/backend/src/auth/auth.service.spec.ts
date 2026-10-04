import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { EmailService } from './email.service';
import { BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: any;
  let jwtService: any;
  let configService: any;
  let emailService: any;

  beforeEach(async () => {
    usersService = {
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      prisma: {
        client: {
          user: {
            findMany: jest.fn(),
          },
        },
      },
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('mockJwtToken'),
      verify: jest.fn(),
    };

    configService = {
      get: jest.fn((key: string) => {
        if (key === 'JWT_SECRET') return 'secret';
        if (key === 'JWT_EXPIRATION') return '900';
        if (key === 'JWT_REFRESH_SECRET') return 'refresh_secret';
        if (key === 'JWT_REFRESH_EXPIRATION') return '604800';
        if (key === 'FRONTEND_URL') return 'http://localhost:3000';
        if (key === 'NODE_ENV') return 'development';
        return null;
      }),
    };

    emailService = {
      sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
      sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
      sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
      sendPasswordChangedEmail: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: EmailService, useValue: emailService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    const registerDto = {
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
    };

    it('should successfully register a new user and send verification email', async () => {
      usersService.findOne.mockResolvedValue(null);
      usersService.create.mockResolvedValue({ id: 'user-1', ...registerDto });

      const result = await service.register(registerDto);

      expect(usersService.findOne).toHaveBeenCalledWith({ email: registerDto.email });
      expect(usersService.findOne).toHaveBeenCalledWith({ username: registerDto.username });
      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          username: registerDto.username,
          email: registerDto.email,
          isEmailVerified: false,
        }),
      );
      expect(emailService.sendVerificationEmail).toHaveBeenCalled();
      expect(result).toHaveProperty('userId', 'user-1');
      expect(result).toHaveProperty('verificationUrl');
    });

    it('should throw BadRequestException if email is already taken', async () => {
      usersService.findOne.mockResolvedValueOnce({ id: 'existing-id' });

      await expect(service.register(registerDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if username is already taken', async () => {
      usersService.findOne.mockResolvedValueOnce(null); // email check passes
      usersService.findOne.mockResolvedValueOnce({ id: 'existing-id' }); // username check fails

      await expect(service.register(registerDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('login', () => {
    const loginDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should successfully login and return tokens', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      const user = {
        id: 'user-1',
        email: 'test@example.com',
        username: 'testuser',
        role: 'MEMBER',
        passwordHash,
        isBanned: false,
      };

      usersService.findOne.mockResolvedValue(user);
      usersService.update.mockResolvedValue(user);

      const result = await service.login(loginDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user).toEqual({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        avatarUrl: undefined,
      });
      expect(usersService.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: { refreshToken: expect.any(String) },
      });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      usersService.findOne.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password does not match', async () => {
      const passwordHash = await bcrypt.hash('different_password', 10);
      usersService.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        passwordHash,
      });

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException if user is permanently banned', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      usersService.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        passwordHash,
        isBanned: true,
        bannedUntil: null,
        banReason: 'Spam nội dung',
      });

      await expect(service.login(loginDto)).rejects.toThrow(BadRequestException);
    });

    it('should auto-unban if temporary ban has expired', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      const pastDate = new Date(Date.now() - 10000);
      const user = {
        id: 'user-1',
        email: 'test@example.com',
        username: 'testuser',
        role: 'MEMBER',
        passwordHash,
        isBanned: true,
        bannedUntil: pastDate,
      };

      usersService.findOne.mockResolvedValue(user);
      usersService.update.mockResolvedValue(user);

      const result = await service.login(loginDto);
      expect(usersService.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: { isBanned: false, bannedUntil: null, banReason: null },
      });
      expect(result).toHaveProperty('accessToken');
    });
  });

  describe('verifyEmail', () => {
    it('should throw BadRequestException if token is invalid or user not found', async () => {
      usersService.prisma.client.user.findMany.mockResolvedValue([]);

      await expect(service.verifyEmail('invalid-token')).rejects.toThrow(BadRequestException);
    });

    it('should mark email as verified and return auth tokens', async () => {
      const user = {
        id: 'user-1',
        email: 'test@example.com',
        username: 'testuser',
        role: 'MEMBER',
      };
      usersService.prisma.client.user.findMany.mockResolvedValue([user]);
      usersService.update.mockResolvedValue(user);

      const result = await service.verifyEmail('valid-token');

      expect(usersService.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: { isEmailVerified: true, verificationToken: null },
      });
      expect(emailService.sendWelcomeEmail).toHaveBeenCalledWith(user.email, user.username);
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('user');
    });
  });

  describe('forgotPassword', () => {
    it('should return generic message without throwing if email does not exist', async () => {
      usersService.findOne.mockResolvedValue(null);

      const result = await service.forgotPassword({ email: 'unknown@example.com' });

      expect(result.message).toContain('Nếu email tồn tại');
      expect(emailService.sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it('should generate reset token and send email if user exists', async () => {
      const user = { id: 'user-1', email: 'test@example.com', username: 'testuser' };
      usersService.findOne.mockResolvedValue(user);
      usersService.update.mockResolvedValue(user);

      const result = await service.forgotPassword({ email: user.email });

      expect(usersService.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: {
          resetPasswordToken: expect.any(String),
          resetPasswordExpires: expect.any(Date),
        },
      });
      expect(emailService.sendPasswordResetEmail).toHaveBeenCalled();
      expect(result.message).toContain('Nếu email tồn tại');
    });
  });

  describe('resetPassword', () => {
    it('should throw BadRequestException if token is invalid or expired', async () => {
      usersService.prisma.client.user.findMany.mockResolvedValue([]);

      await expect(
        service.resetPassword({ token: 'bad-token', newPassword: 'newPassword123' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should update password and clear reset token on success', async () => {
      const user = { id: 'user-1', email: 'test@example.com', username: 'testuser' };
      usersService.prisma.client.user.findMany.mockResolvedValue([user]);
      usersService.update.mockResolvedValue(user);

      const result = await service.resetPassword({
        token: 'valid-token',
        newPassword: 'newPassword123',
      });

      expect(usersService.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: {
          passwordHash: expect.any(String),
          resetPasswordToken: null,
          resetPasswordExpires: null,
        },
      });
      expect(emailService.sendPasswordChangedEmail).toHaveBeenCalled();
      expect(result.message).toContain('Đặt lại mật khẩu thành công');
    });
  });

  describe('validateGoogleUser', () => {
    it('should login existing user with Google', async () => {
      const existingUser = {
        id: 'user-1',
        email: 'google@example.com',
        username: 'googleuser',
        role: 'MEMBER',
      };
      usersService.findOne.mockResolvedValue(existingUser);
      usersService.update.mockResolvedValue(existingUser);

      const result = await service.validateGoogleUser({
        email: 'google@example.com',
        username: 'googleuser',
        picture: 'http://pic.jpg',
      });

      expect(result).toHaveProperty('accessToken');
      expect(emailService.sendWelcomeEmail).not.toHaveBeenCalled();
    });

    it('should create new user and send welcome email for first-time Google login', async () => {
      usersService.findOne.mockResolvedValue(null);
      const newUser = {
        id: 'user-2',
        email: 'newgoogle@example.com',
        username: 'newgoogle',
        role: 'MEMBER',
      };
      usersService.create.mockResolvedValue(newUser);
      usersService.update.mockResolvedValue(newUser);

      const result = await service.validateGoogleUser({
        email: newUser.email,
        username: newUser.username,
        picture: 'http://pic.jpg',
      });

      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: newUser.email,
          username: newUser.username,
          isEmailVerified: true,
        }),
      );
      expect(emailService.sendWelcomeEmail).toHaveBeenCalledWith(newUser.email, newUser.username);
      expect(result).toHaveProperty('accessToken');
    });
  });

  describe('refreshAccessToken', () => {
    it('should throw UnauthorizedException if jwt verify fails', async () => {
      jwtService.verify.mockImplementation(() => {
        throw new Error('jwt expired');
      });

      await expect(
        service.refreshAccessToken({ refreshToken: 'expired-token' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if stored token does not match', async () => {
      jwtService.verify.mockReturnValue({ sub: 'user-1' });
      usersService.findOne.mockResolvedValue({ id: 'user-1', refreshToken: 'different-token' });

      await expect(
        service.refreshAccessToken({ refreshToken: 'incoming-token' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should rotate and return new tokens on valid refresh token', async () => {
      jwtService.verify.mockReturnValue({ sub: 'user-1' });
      usersService.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        role: 'MEMBER',
        refreshToken: 'valid-token',
      });
      usersService.update.mockResolvedValue({});

      const result = await service.refreshAccessToken({ refreshToken: 'valid-token' });

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(usersService.update).toHaveBeenCalled();
    });
  });

  describe('changePassword', () => {
    it('should throw NotFoundException if user does not exist', async () => {
      usersService.findOne.mockResolvedValue(null);

      await expect(
        service.changePassword('non-existent', 'oldPass', 'newPass123'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if current password is wrong', async () => {
      const hash = await bcrypt.hash('actualPassword', 10);
      usersService.findOne.mockResolvedValue({ id: 'user-1', passwordHash: hash });

      await expect(
        service.changePassword('user-1', 'wrongOldPass', 'newPass123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if new password is less than 6 characters', async () => {
      const hash = await bcrypt.hash('actualPassword', 10);
      usersService.findOne.mockResolvedValue({ id: 'user-1', passwordHash: hash });

      await expect(
        service.changePassword('user-1', 'actualPassword', '12345'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should update password when validation passes', async () => {
      const hash = await bcrypt.hash('actualPassword', 10);
      usersService.findOne.mockResolvedValue({ id: 'user-1', passwordHash: hash });
      usersService.update.mockResolvedValue({});

      const result = await service.changePassword('user-1', 'actualPassword', 'validNewPassword');

      expect(usersService.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { passwordHash: expect.any(String) },
      });
      expect(result.message).toContain('Đổi mật khẩu thành công');
    });
  });
});
