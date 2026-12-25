import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category?: string;

  /** USD, whole cents. Changing it is limited to once per 24 hours. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10000)
  price?: number;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  duration?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(8000)
  description?: string;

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
  @MaxLength(512)
  thumbnailImageKey?: string;

  @IsOptional()
  @IsString()
  @IsIn(['published', 'draft', 'archived'])
  status?: string;
}
