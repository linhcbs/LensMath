import { IsString, IsNotEmpty, IsOptional, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PenaltyDto } from './penalty.dto';

export class ResolveReportDto {
  @IsString()
  @IsNotEmpty()
  targetType: 'post' | 'comment' | 'user' | 'question' | 'answer';

  @IsString()
  @IsNotEmpty()
  targetId: string;

  @IsOptional()
  @IsString({ each: true })
  reportIds?: string[];

  @IsEnum(['AGREE', 'DISAGREE'])
  decision: 'AGREE' | 'DISAGREE';

  @IsOptional()
  @ValidateNested()
  @Type(() => PenaltyDto)
  penalty?: PenaltyDto;

  @IsOptional()
  @IsString()
  adminNote?: string;
}
