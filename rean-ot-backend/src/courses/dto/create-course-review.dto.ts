import { IsInt, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateCourseReviewDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @MaxLength(4000)
  comment: string;
}


