import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateResponseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message: string;

  /** Optional: one of the responding teacher's own published courses. */
  @IsOptional()
  @IsUUID()
  courseId?: string;
}
