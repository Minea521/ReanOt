import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { EmailOnlyDto, ResetPasswordDto, VerifyEmailDto } from './dto/auth-forms.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';
import { TurnstileService } from '../infra/turnstile.service';

/** Visitor IP as seen by Cloudflare (behind Cloudflare Tunnel, req.ip is the tunnel). */
function clientIp(req: Request): string | undefined {
  const cf = req.headers['cf-connecting-ip'];
  return (Array.isArray(cf) ? cf[0] : cf) || req.ip || undefined;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly turnstile: TurnstileService,
  ) {}

  @Post('register')
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    await this.turnstile.assertHuman(dto.turnstileToken, clientIp(req));
    return this.auth.register(dto);
  }

  @Post('verify-email')
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.auth.verifyEmail(dto.email, dto.code);
  }

  @Post('resend-verification')
  async resendVerification(@Body() dto: EmailOnlyDto, @Req() req: Request) {
    await this.turnstile.assertHuman(dto.turnstileToken, clientIp(req));
    return this.auth.resendVerification(dto.email);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() dto: EmailOnlyDto, @Req() req: Request) {
    await this.turnstile.assertHuman(dto.turnstileToken, clientIp(req));
    return this.auth.forgotPassword(dto.email);
  }

  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto.email, dto.code, dto.newPassword);
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    await this.turnstile.assertHuman(dto.turnstileToken, clientIp(req));
    return this.auth.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: User) {
    return await this.auth.toPublicUser(user);
  }
}
