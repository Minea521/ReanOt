import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class CreateRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  subject: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description: string;

  // `budget`, `schedule` and `location` are left over from 1-on-1 tutoring and hidden for now:
  // the global ValidationPipe strips them, the columns stay, and location is always 'online'.
}
