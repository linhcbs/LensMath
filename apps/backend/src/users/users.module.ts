import { Module, forwardRef } from '@nestjs/common';
import { UsersService } from './users.service';
import { GamificationService } from './gamification.service';
import { UsersController } from './users.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, CloudinaryModule, forwardRef(() => AuthModule)],
  controllers: [UsersController],
  providers: [UsersService, GamificationService],
  exports: [UsersService, GamificationService],
})
export class UsersModule {}
