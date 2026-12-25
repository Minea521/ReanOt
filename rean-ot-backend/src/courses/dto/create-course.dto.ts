import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateCourseDto {
  /** Teacher Agreement; required when a teacher creates a course (checked in the service). */
  @IsOptional()
  @IsBoolean()
  acceptTerms?: boolean;

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsString()
  @MinLength(1)
  @MaxLength(40)
  duration: string;

  @IsString()
  @MinLength(1)
  @MaxLength(8000)
  description: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  thumbnailGradient?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  previewVideoKey?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  teacherId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  teacherName?: string;

  @IsOptional()
  @IsString()
  @IsIn(['recorded', 'live'])
  courseType?: string;

  @IsOptional()
  @IsString()
  @IsIn(['published', 'draft', 'archived'])
  status?: string;
}
