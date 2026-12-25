import { IsEmail, IsString, MinLength } from 'class-validator';
import { TurnstileFields } from './auth-forms.dto';

export class RegisterDto extends TurnstileFields {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @MinLength(2)
  name: string;
}
