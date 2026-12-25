import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { TurnstileFields } from './auth-forms.dto';

export class LoginDto extends TurnstileFields {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(1)
  password: string;

  @IsBoolean()
  @IsOptional()
  rememberMe?: boolean;
}
