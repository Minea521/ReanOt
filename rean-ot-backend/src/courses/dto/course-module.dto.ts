import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

/** Used for both creating and renaming a module. */
export class SaveModuleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title: string;
}

export class ReorderModulesDto {
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  moduleIds: string[];
}

export class ReorderLessonsDto {
  /** Full ordered list of lesson ids for the target module. */
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  lessonIds: string[];

  /** Module the lessons belong to after the reorder (lets a lesson move between modules). */
  @IsOptional()
  @IsUUID()
  moduleId?: string;
}

export class SetModuleFreeDto {
  @IsBoolean()
  isFree: boolean;
}
