import { IsString, IsNotEmpty, IsOptional, IsUUID, MaxLength, IsIn } from 'class-validator';

export class CreateCommentDto {
  @IsString()
  @IsNotEmpty({ message: 'Nội dung bình luận không được để trống' })
  @MaxLength(2000, { message: 'Bình luận không được vượt quá 2.000 ký tự' })
  content: string;

  @IsOptional()
  @IsUUID()
  postId?: string;

  @IsOptional()
  @IsUUID()
  parentCommentId?: string;
}

export class VoteCommentDto {
  @IsIn([1, -1], { message: 'Giá trị vote chỉ có thể là 1 (upvote) hoặc -1 (downvote)' })
  value: 1 | -1;
}
