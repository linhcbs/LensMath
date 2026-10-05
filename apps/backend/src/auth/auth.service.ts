import { Injectable, UnauthorizedException, BadRequestException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto, LoginDto, ResetPasswordDto, ForgotPasswordDto, RefreshTokenDto } from './dto/auth.dto';
import { randomBytes } from 'crypto';
import { EmailService } from './email.service';
import type { Request } from 'express';
import { UserRole, User } from '@lensmath/db';
import type { GoogleUser, JwtPayload } from './interfaces/authenticated-request.interface';

export function parseExpiresIn(val: string | number | undefined, defaultVal: string | number): any {
  if (!val) return defaultVal;
  const str = String(val).trim();
  if (/^\d+$/.test(str)) {
    return parseInt(str, 10);
  }
  return str;
}

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private emailService: EmailService,
  ) {}

  // ─── Helpers ────────────────────────────────────────────────────────────────

  getFrontendUrl(req?: Partial<Request>): string {
    const raw = this.configService.get<string>('FRONTEND_URL');
    const configuredOrigins = raw ? raw.split(',').map((u) => u.trim()) : ['http://localhost:3000'];
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';

    // In production, strictly return the configured front-end URL to prevent open redirect
    if (isProd) {
      return configuredOrigins[0];
    }

    // In development only, allow verified local network addresses
    if (req?.headers?.['x-forwarded-host']) {
      const rawHost = String(req.headers['x-forwarded-host']).split(':')[0];
      if (
        /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|100\.\d+\.\d+\.\d+)$/.test(
          rawHost,
        )
      ) {
        const proto = req.headers['x-forwarded-proto'] || 'http';
        return `${proto}://${rawHost}:3000`;
      }
    }

    return configuredOrigins[0] || 'http://localhost:3000';
  }

  private get frontendUrl(): string {
    return this.getFrontendUrl();
  }

  private signTokens(payload: { sub: string; email: string; role: string }) {
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_SECRET')!,
      expiresIn: parseExpiresIn(this.configService.get<string>('JWT_EXPIRATION'), '15m'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET')!,
      expiresIn: parseExpiresIn(this.configService.get<string>('JWT_REFRESH_EXPIRATION'), '7d'),
    });

    return { accessToken, refreshToken };
  }

  private formatUser(user: { id: string; username: string; email: string; role: UserRole; avatarUrl: string | null }) {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
    };
  }

  async verifyCaptcha(token?: string, action?: string): Promise<boolean> {
    const secretKey = this.configService.get<string>('RECAPTCHA_SECRET_KEY');
    if (!secretKey || secretKey === 'your_recaptcha_secret_key') {
      return true; // Optional/disabled if key not configured
    }

    if (!token) {
      throw new BadRequestException('Không thể xác thực reCAPTCHA, vui lòng thử lại.');
    }

    try {
      const verifyUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${encodeURIComponent(secretKey)}&response=${encodeURIComponent(token)}`;
      const res = await fetch(verifyUrl, { method: 'POST' });
      const data = (await res.json()) as {
        success?: boolean;
        score?: number;
        action?: string;
        'error-codes'?: string[];
      };

      if (!data.success) return false;

      // reCAPTCHA v3: validate score (>= 0.5) and action
      if (typeof data.score === 'number') {
        const minScore = 0.5;
        if (data.score < minScore) {
          throw new BadRequestException(`Xác thực reCAPTCHA thất bại (score: ${data.score}). Vui lòng thử lại.`);
        }
        if (action && data.action && data.action !== action) {
          throw new BadRequestException('Xác thực reCAPTCHA không hợp lệ (action mismatch).');
        }
      }

      return true;
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException('Không thể xác thực reCAPTCHA, vui lòng thử lại.');
    }
  }

  // ─── Register ────────────────────────────────────────────────────────────────

  async register(registerDto: RegisterDto) {
    const { username, email, password, captchaToken } = registerDto;

    const secretKey = this.configService.get<string>('RECAPTCHA_SECRET_KEY');
    if (secretKey && secretKey !== 'your_recaptcha_secret_key') {
      const isCaptchaValid = await this.verifyCaptcha(captchaToken, 'register');
      if (!isCaptchaValid) {
        throw new BadRequestException('Xác thực reCAPTCHA không thành công.');
      }
    }

    const existingEmail = await this.usersService.findOne({ email });
    if (existingEmail) throw new BadRequestException('Email đã được sử dụng.');

    const existingUsername = await this.usersService.findOne({ username });
    if (existingUsername) throw new BadRequestException('Tên người dùng đã tồn tại.');

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const verificationToken = randomBytes(32).toString('hex');

    const user = await this.usersService.create({
      username,
      email,
      passwordHash,
      verificationToken,
      isEmailVerified: false,
    });

    const verifyUrl = `${this.frontendUrl}/auth/verify-email?token=${verificationToken}`;

    // Gửi email xác thực (không throw nếu thất bại)
    await this.emailService.sendVerificationEmail(email, username, verifyUrl).catch(() => {});

    return {
      message: 'Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản.',
      userId: user.id,
      // Chỉ trả về verifyUrl trong môi trường dev để test nhanh
      ...(this.configService.get('NODE_ENV') !== 'production' && { verificationUrl: verifyUrl }),
    };
  }

  // ─── Login ───────────────────────────────────────────────────────────────────

  async login(loginDto: LoginDto) {
    const secretKey = this.configService.get<string>('RECAPTCHA_SECRET_KEY');
    if (secretKey && secretKey !== 'your_recaptcha_secret_key') {
      const isCaptchaValid = await this.verifyCaptcha(loginDto.captchaToken, 'login');
      if (!isCaptchaValid) {
        throw new BadRequestException('Xác thực reCAPTCHA không thành công.');
      }
    }

    const user = await this.usersService.findOne({ email: loginDto.email });

    if (!user) throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.');

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.passwordHash);
    if (!isPasswordValid) throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.');

    if (user.isBanned) {
      if (user.bannedUntil && new Date(user.bannedUntil) <= new Date()) {
        await this.usersService.update({
          where: { id: user.id },
          data: { isBanned: false, bannedUntil: null, banReason: null },
        });
      } else {
        const timeStr = user.bannedUntil
          ? `đến ${new Date(user.bannedUntil).toLocaleString('vi-VN')}`
          : 'vĩnh viễn';
        throw new BadRequestException(
          `Tài khoản của bạn đã bị khóa ${timeStr}. Lý do: ${user.banReason || 'Vi phạm quy tắc cộng đồng'}`,
        );
      }
    }

    const payload = { sub: user.id, email: user.email, role: user.role };
    const { accessToken, refreshToken } = this.signTokens(payload);

    await this.usersService.update({ where: { id: user.id }, data: { refreshToken } });

    return { accessToken, refreshToken, user: this.formatUser(user) };
  }

  // ─── Verify Email ────────────────────────────────────────────────────────────

  async verifyEmail(token: string) {
    const users = await this.usersService['prisma'].client.user.findMany({
      where: { verificationToken: token },
    });
    const user = users[0];

    if (!user) throw new BadRequestException('Mã xác thực email không hợp lệ hoặc đã hết hạn.');

    await this.usersService.update({
      where: { id: user.id },
      data: { isEmailVerified: true, verificationToken: null },
    });

    // Tạo tokens để frontend tự đăng nhập sau khi verify
    const payload = { sub: user.id, email: user.email, role: user.role };
    const { accessToken, refreshToken } = this.signTokens(payload);

    await this.usersService.update({ where: { id: user.id }, data: { refreshToken } });

    // Gửi email chào mừng sau khi xác thực thành công
    await this.emailService.sendWelcomeEmail(user.email, user.username).catch(() => {});

    return {
      message: 'Xác thực email thành công! Đang đăng nhập...',
      accessToken,
      refreshToken,
      user: this.formatUser(user),
    };
  }

  // ─── Forgot Password ─────────────────────────────────────────────────────────

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const user = await this.usersService.findOne({ email: forgotPasswordDto.email });

    // Luôn trả về message chung để tránh email enumeration attack
    const genericMessage = 'Nếu email tồn tại trong hệ thống, một liên kết đặt lại mật khẩu đã được gửi.';

    if (!user) return { message: genericMessage };

    const resetToken = randomBytes(32).toString('hex');
    const expires = new Date();
    expires.setHours(expires.getHours() + 1);

    await this.usersService.update({
      where: { id: user.id },
      data: { resetPasswordToken: resetToken, resetPasswordExpires: expires },
    });

    const resetUrl = `${this.frontendUrl}/auth/reset-password?token=${resetToken}`;

    await this.emailService.sendPasswordResetEmail(user.email, user.username, resetUrl).catch(() => {});

    return {
      message: genericMessage,
      ...(this.configService.get('NODE_ENV') !== 'production' && { resetUrl }),
    };
  }

  // ─── Reset Password ──────────────────────────────────────────────────────────

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    const users = await this.usersService['prisma'].client.user.findMany({
      where: {
        resetPasswordToken: resetPasswordDto.token,
        resetPasswordExpires: { gt: new Date() },
      },
    });
    const user = users[0];

    if (!user) throw new BadRequestException('Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(resetPasswordDto.newPassword, salt);

    await this.usersService.update({
      where: { id: user.id },
      data: { passwordHash, resetPasswordToken: null, resetPasswordExpires: null },
    });

    // Gửi email xác nhận mật khẩu đã đổi
    await this.emailService.sendPasswordChangedEmail(user.email, user.username).catch(() => {});

    return { message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.' };
  }

  // ─── Google OAuth ────────────────────────────────────────────────────────────

  async validateGoogleUser(googleUser: GoogleUser) {
    let user = await this.usersService.findOne({ email: googleUser.email });
    const isNewUser = !user;

    if (!user) {
      const dummyPassword = await bcrypt.hash(randomBytes(16).toString('hex'), 10);
      let chosenUsername = googleUser.username || googleUser.email.split('@')[0];
      
      // Ensure unique username
      const existingUserWithUsername = await this.usersService.findOne({ username: chosenUsername });
      if (existingUserWithUsername) {
        chosenUsername = `${chosenUsername}_${randomBytes(3).toString('hex')}`;
      }

      user = await this.usersService.create({
        email: googleUser.email,
        username: chosenUsername,
        passwordHash: dummyPassword,
        avatarUrl: googleUser.picture,
        isEmailVerified: true, // Google accounts have pre-verified email
      });
    }

    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    const { accessToken, refreshToken } = this.signTokens(payload);

    await this.usersService.update({ where: { id: user.id }, data: { refreshToken } });

    // Gửi email chào mừng chỉ cho user đăng ký lần đầu qua Google
    if (isNewUser) {
      await this.emailService.sendWelcomeEmail(user.email, user.username).catch(() => {});
    }

    return { accessToken, refreshToken, user: this.formatUser(user) };
  }

  // ─── Refresh Token ───────────────────────────────────────────────────────────

  async refreshAccessToken(refreshTokenDto: RefreshTokenDto) {
    const { refreshToken } = refreshTokenDto;
    let payload: JwtPayload;

    try {
      payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token không hợp lệ hoặc đã hết hạn.');
    }

    const user = await this.usersService.findOne({ id: payload.sub });
    if (!user || user.refreshToken !== refreshToken) {
      throw new UnauthorizedException('Refresh token không khớp hoặc đã bị thu hồi.');
    }

    const newPayload = { sub: user.id, email: user.email, role: user.role };
    const { accessToken, refreshToken: newRefreshToken } = this.signTokens(newPayload);

    await this.usersService.update({
      where: { id: user.id },
      data: { refreshToken: newRefreshToken },
    });

    return { accessToken, refreshToken: newRefreshToken };
  }

  // ─── Logout ──────────────────────────────────────────────────────────────────

  async logout(userId: string) {
    await this.usersService.update({ where: { id: userId }, data: { refreshToken: null } });
    return { message: 'Đăng xuất thành công.' };
  }

  // ─── Get Profile ─────────────────────────────────────────────────────────────

  async getProfile(userId: string) {
    const user = await this.usersService.findOne({ id: userId });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng.');
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      creditPoints: user.creditPoints,
      isEmailVerified: user.isEmailVerified,
      createdAt: user.createdAt,
    };
  }

  // ─── Change Password ─────────────────────────────────────────────────────────

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.usersService.findOne({ id: userId });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng.');

    const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isPasswordValid) throw new BadRequestException('Mật khẩu hiện tại không chính xác.');

    if (newPassword.length < 6) throw new BadRequestException('Mật khẩu mới phải có ít nhất 6 ký tự.');

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await this.usersService.update({ where: { id: userId }, data: { passwordHash } });

    return { message: 'Đổi mật khẩu thành công.' };
  }
}
