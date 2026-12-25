import {
  Column,
  CreateDateColumn,
  Entity,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserRole } from '../common/enums/user-role.enum';
import { Teacher } from './teacher.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'password_hash', select: false })
  passwordHash: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.STUDENT })
  role: UserRole;

  @Column({ default: '?' })
  avatar: string;

  @Column({ name: 'avatar_color', default: 'bg-blue-600' })
  avatarColor: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'is_suspended', type: 'boolean', default: false })
  isSuspended: boolean;

  @Column({ name: 'is_verified', type: 'boolean', default: false })
  isVerified: boolean;

  @Column({ name: 'verification_code', type: 'varchar', nullable: true, select: false })
  verificationCode: string | null;

  @Column({ name: 'verification_expires', type: 'timestamp', nullable: true, select: false })
  verificationExpires: Date | null;

  @Column({ name: 'reset_code', type: 'varchar', nullable: true, select: false })
  resetCode: string | null;

  @Column({ name: 'reset_expires', type: 'timestamp', nullable: true, select: false })
  resetExpires: Date | null;

  /** Wrong guesses at the current code; the code is cancelled after AuthService.MAX_CODE_ATTEMPTS. */
  @Column({ name: 'verification_attempts', type: 'int', default: 0, select: false })
  verificationAttempts: number;

  @Column({ name: 'reset_attempts', type: 'int', default: 0, select: false })
  resetAttempts: number;

  /** Code emails (verification + reset) sent to this address: cooldown and daily cap. */
  @Column({ name: 'email_sent_at', type: 'timestamptz', nullable: true, select: false })
  emailSentAt: Date | null;

  /** 'YYYY-MM-DD' in Asia/Phnom_Penh that emailSentCount refers to. */
  @Column({ name: 'email_sent_day', type: 'varchar', length: 10, nullable: true, select: false })
  emailSentDay: string | null;

  @Column({ name: 'email_sent_count', type: 'int', default: 0, select: false })
  emailSentCount: number;

  @OneToOne(() => Teacher, (t) => t.user, { nullable: true })
  teacherProfile?: Teacher;
}
