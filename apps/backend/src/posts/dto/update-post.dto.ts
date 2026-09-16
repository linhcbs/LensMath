import { IsString, IsOptional, IsEnum, IsArray, MinLength } from 'class-validator';
import { PostStatus } from '@lensmath/db';

export class UpdatePostDto {
  @IsString()
  @IsOptional()
  @MinLength(3, { message: 'Tiêu đề phải dài ít nhất 3 ký tự' })
  title?: string;

  @IsString()
  @IsOptional()
  content?: string;

  @IsString()
  @IsOptional()
  coverImageUrl?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  mediaUrls?: string[];

  @IsEnum(PostStatus)
  @IsOptional()
  status?: PostStatus;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @IsString()
  @IsOptional()
  locale?: string;
}
