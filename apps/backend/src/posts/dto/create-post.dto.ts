import { IsString, IsNotEmpty, IsOptional, IsEnum, IsArray, MinLength, MaxLength, ArrayMaxSize } from 'class-validator';
import { PostStatus } from '@lensmath/db';

export class CreatePostDto {
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề không được để trống' })
  @MinLength(3, { message: 'Tiêu đề phải dài ít nhất 3 ký tự' })
  @MaxLength(255, { message: 'Tiêu đề không được vượt quá 255 ký tự' })
  title: string;

  @IsString()
  @IsNotEmpty({ message: 'Nội dung không được để trống' })
  @MaxLength(100000, { message: 'Nội dung bài viết vượt quá giới hạn cho phép (100.000 ký tự)' })
  content: string;

  @IsString()
  @IsOptional()
  @MaxLength(2000, { message: 'Đường dẫn ảnh bìa không hợp lệ' })
  coverImageUrl?: string;

  @IsArray()
  @ArrayMaxSize(6, { message: 'Mỗi bài viết chỉ được phép tối đa 6 ảnh' })
  @IsString({ each: true })
  @IsOptional()
  mediaUrls?: string[];

  @IsEnum(PostStatus)
  @IsOptional()
  status?: PostStatus;

  @IsArray()
  @ArrayMaxSize(10, { message: 'Mỗi bài viết chỉ được phép tối đa 10 tags' })
  @IsString({ each: true })
  @MaxLength(50, { each: true, message: 'Mỗi tag không được dài quá 50 ký tự' })
  @IsOptional()
  tags?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(10)
  locale?: string;
}
