import { Controller, Get, UseGuards } from '@nestjs/common';
import { AppService } from './app.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { Roles } from './auth/roles.decorator';
import { UserRole } from '@lensmath/db';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  checkHealth() {
    return this.appService.checkHealth();
  }

  // Demo endpoints for Role-based Access Control (Phase 1)
  @Get('public-content')
  getPublicContent() {
    return {
      message: 'Nội dung công khai (Dành cho Guest, Member, Admin)',
      access: 'Guest / Public',
      timestamp: new Date().toISOString(),
    };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MEMBER, UserRole.ADMIN)
  @Get('member-content')
  getMemberContent() {
    return {
      message: 'Nội dung dành cho Member và Admin (Yêu cầu đăng nhập)',
      access: 'Member / Admin',
      timestamp: new Date().toISOString(),
    };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin-content')
  getAdminContent() {
    return {
      message: 'Nội dung bảo mật dành riêng cho Admin',
      access: 'Admin Only',
      timestamp: new Date().toISOString(),
    };
  }
}
