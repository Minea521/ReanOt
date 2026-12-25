import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateLessonDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title: string;

  @IsString()
  @MinLength(1)
  @MaxLength(40)
  duration: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  description?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder: number;

  @IsOptional()
  @IsBoolean()
  requiresPrevious?: boolean;

  /** Module to add the lesson to; defaults to the course's last module. */
  @IsOptional()
  @IsUUID()
  moduleId?: string;
}

export class SetRequiresPreviousDto {
  @IsBoolean()
  requiresPrevious: boolean;
}
