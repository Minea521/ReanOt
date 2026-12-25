import {
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import { DataSource } from 'typeorm';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole } from '../common/enums/user-role.enum';
import { User } from '../entities/user.entity';
import { ResendInfraService } from '../infra/resend-infra.service';

/** Wrong guesses allowed per code before it is cancelled (6-digit codes: 1 in 200,000 per code). */
const MAX_CODE_ATTEMPTS = 5;
/** Code emails (verification + password reset) per address. */
const EMAIL_COOLDOWN_SECONDS = 60;
const MAX_CODE_EMAILS_PER_DAY = 5;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly resendService: ResendInfraService,
    private readonly db: DataSource,
  ) {}

  async toPublicUser(user: User) {
    const publicUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      avatarUrl: undefined as string | undefined,
      avatarColor: user.avatarColor,
      isSuspended: user.isSuspended,
      isVerified: user.isVerified,
    };

    publicUser.avatarUrl = (await this.usersService.sanitizeUser(user)).avatarUrl;

    return publicUser;
  }

  /** 6-digit code from a cryptographically secure source. */
  private generateNumericCode(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  /**
   * Counts one guess at a verification/reset code, atomically (parallel requests can't sneak past
   * the limit). After MAX_CODE_ATTEMPTS the code is cancelled and a new one must be requested.
   */
  private async countCodeAttempt(userId: string, kind: 'verification' | 'reset') {
    const col = kind === 'verification' ? 'verification_attempts' : 'reset_attempts';
    const rows: unknown[] = await this.db.query(
      `UPDATE users SET ${col} = ${col} + 1 WHERE id = $1 AND ${col} < $2 RETURNING ${col}`,
      [userId, MAX_CODE_ATTEMPTS],
    );
    if (!rows.length || (Array.isArray(rows[0]) && !(rows[0] as unknown[]).length)) {
      const codeCol = kind === 'verification' ? 'verification_code' : 'reset_code';
      await this.db.query(`UPDATE users SET ${codeCol} = NULL WHERE id = $1`, [userId]);
      throw new HttpException('Too many wrong attempts. Please request a new code.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  /** Cooldown and daily cap for code emails to one address, checked and counted atomically. */
  private async reserveCodeEmail(userId: string) {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(new Date());
    const rows: unknown[] = await this.db.query(
      `UPDATE users SET
         email_sent_count = CASE WHEN email_sent_day = $2 THEN email_sent_count + 1 ELSE 1 END,
         email_sent_day = $2,
         email_sent_at = now()
       WHERE id = $1
         AND (email_sent_at IS NULL OR email_sent_at < now() - make_interval(secs => $3))
         AND (email_sent_day IS DISTINCT FROM $2 OR email_sent_count < $4)
       RETURNING email_sent_count`,
      [userId, day, EMAIL_COOLDOWN_SECONDS, MAX_CODE_EMAILS_PER_DAY],
    );
    if (!rows.length || (Array.isArray(rows[0]) && !(rows[0] as unknown[]).length)) {
      throw new HttpException(
        `Please wait a minute before requesting another code (at most ${MAX_CODE_EMAILS_PER_DAY} per day).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }


  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const initials = this.usersService.initialsFromName(dto.name);
    
    const verificationCode = this.generateNumericCode();
    const verificationExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
      role: UserRole.STUDENT,
      avatar: initials,
      avatarColor: 'bg-blue-600',
      verificationCode,
      verificationExpires,
    });

    return {
      message: 'Registration successful. Please go to the verification page to request your code.',
      userId: user.id,
    };
  }

  async verifyEmail(email: string, code: string) {
    const user = await this.usersService.findByEmailWithCodes(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isVerified) {
      throw new BadRequestException('Email already verified');
    }

    await this.countCodeAttempt(user.id, 'verification');
    if (
      !user.verificationCode ||
      !user.verificationExpires ||
      user.verificationCode !== code ||
      user.verificationExpires < new Date()
    ) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    user.isVerified = true;
    user.verificationCode = null;
    user.verificationExpires = null;
    user.verificationAttempts = 0;
    await this.usersService.save(user);

    return this.buildAuthResponse(user);
  }

  async resendVerification(email: string) {
    const user = await this.usersService.findByEmailWithCodes(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isVerified) {
      throw new BadRequestException('Email already verified');
    }

    await this.reserveCodeEmail(user.id);
    const verificationCode = this.generateNumericCode();
    user.verificationCode = verificationCode;
    user.verificationExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.verificationAttempts = 0;
    await this.usersService.save(user);

    await this.resendService.sendVerificationCode(user.email, verificationCode);

    return { message: 'Verification code resent successfully' };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    if (!user) {
      throw new NotFoundException('EMAIL_NOT_REGISTERED');
    }

    if (!user.isVerified) {
      throw new ForbiddenException('EMAIL_NOT_VERIFIED');
    }

    if (user.isSuspended) {
      throw new ForbiddenException('Your account has been suspended. Please contact support.');
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid password');
    }
    return this.buildAuthResponse(user, !!dto.rememberMe);
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmailWithCodes(email);
    if (!user) {
      // Don't leak user existence in prod, but for now simple
      throw new NotFoundException('User not found');
    }

    await this.reserveCodeEmail(user.id);
    const resetCode = this.generateNumericCode();
    user.resetCode = resetCode;
    user.resetExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.resetAttempts = 0;
    await this.usersService.save(user);

    await this.resendService.sendResetCode(user.email, resetCode);

    return { message: 'Password reset code sent successfully' };
  }

  async resetPassword(email: string, code: string, newPassword: string) {
    const user = await this.usersService.findByEmailWithCodes(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.countCodeAttempt(user.id, 'reset');
    if (
      !user.resetCode ||
      !user.resetExpires ||
      user.resetCode !== code ||
      user.resetExpires < new Date()
    ) {
      throw new BadRequestException('Invalid or expired reset code');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetCode = null;
    user.resetExpires = null;
    user.resetAttempts = 0;
    await this.usersService.save(user);

    return { message: 'Password reset successful' };
  }

  private async buildAuthResponse(user: User, rememberMe = false) {
    const accessToken = await this.signToken(user, rememberMe);
    return {
      accessToken,
      user: await this.toPublicUser(user),
    };
  }

  private signToken(user: User, rememberMe = false) {
    const expiresIn = rememberMe ? '7d' : '24h';
    return this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
      },
      { expiresIn },
    );
  }
}
