import { Controller, Get, Patch, Param, UseGuards, Request } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async getMyNotifications(@Request() req: any) {
    const userId = req.user.id || req.user.sub;
    return this.notificationsService.findForUser(userId);
  }

  @Patch(':id/read')
  async markRead(@Param('id') id: string, @Request() req: any) {
    const userId = req.user.id || req.user.sub;
    return this.notificationsService.markAsRead(id, userId);
  }

  @Patch('read-all')
  async markAllRead(@Request() req: any) {
    const userId = req.user.id || req.user.sub;
    return this.notificationsService.markAllAsRead(userId);
  }
}
