import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { JwtPayload, AuthenticatedUser } from './interfaces/authenticated-request.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET')!,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.usersService.findOne({ id: payload.sub });
    if (!user) {
      throw new UnauthorizedException();
    }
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
        throw new UnauthorizedException(`Tài khoản bị khóa ${timeStr}. Lý do: ${user.banReason || 'Vi phạm quy tắc'}`);
      }
    }
    // Return the user object, this will be attached to the request object as req.user
    return { id: user.id, email: user.email, role: user.role };
  }
}
