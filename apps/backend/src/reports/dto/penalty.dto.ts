import { IsOptional, IsEnum, IsNumber, IsBoolean } from 'class-validator';

export class PenaltyDto {
  @IsOptional()
  @IsEnum(['1d', '3d', '7d', '10d', '30d', 'permanent', 'none'])
  banDuration?: '1d' | '3d' | '7d' | '10d' | '30d' | 'permanent' | 'none';

  @IsOptional()
  @IsNumber()
  deductCredits?: number;

  @IsOptional()
  @IsBoolean()
  deleteContent?: boolean;
}
