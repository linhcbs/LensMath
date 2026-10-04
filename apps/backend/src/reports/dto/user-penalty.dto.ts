import { IsString, IsNotEmpty, IsOptional, IsEnum, IsNumber } from 'class-validator';

export class UserPenaltyDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsEnum(['BAN', 'UNBAN', 'ADJUST_CREDITS'])
  action: 'BAN' | 'UNBAN' | 'ADJUST_CREDITS';

  @IsOptional()
  @IsEnum(['1d', '3d', '7d', '10d', '30d', 'permanent'])
  banDuration?: '1d' | '3d' | '7d' | '10d' | '30d' | 'permanent';

  @IsOptional()
  @IsNumber()
  creditPointsDiff?: number;

  @IsOptional()
  @IsString()
  reason?: string;
}
