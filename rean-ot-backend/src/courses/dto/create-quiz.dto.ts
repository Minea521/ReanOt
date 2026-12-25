import { IsArray, IsBoolean, IsIn, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class QuizOptionDto {
  @IsString()
  id: string;

  @IsString()
  text: string;

  @IsBoolean()
  isCorrect: boolean;
}

class QuizQuestionDto {
  @IsString()
  id: string;

  @IsString()
  question: string;

  @IsIn(['single', 'multiple'])
  type: 'single' | 'multiple';

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuizOptionDto)
  options: QuizOptionDto[];

  @IsOptional()
  @IsString()
  explanation?: string;
}

export class SaveQuizDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuizQuestionDto)
  questions: QuizQuestionDto[];
}