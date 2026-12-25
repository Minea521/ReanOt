import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Course } from './course/course.entity';

/**
 * - pending: QR issued, payment not confirmed yet (also while awaiting the final check after expiry)
 * - paid: Bakong confirmed a matching payment; the user is enrolled
 * - expired: QR expired and the final check found no payment
 * - review: needs a human: the payment doesn't match the order (amount/currency/account), or the
 *   student was already enrolled (refund). Only 'paid' orders count towards earnings.
 */
export type PaymentOrderStatus = 'pending' | 'paid' | 'expired' | 'review';

/** One KHQR payment attempt for one course. */
@Entity('payment_orders')
@Index(['userId', 'status'])
@Index(['status', 'expiresAt'])
@Index(['courseId', 'status', 'paidAt'])
export class PaymentOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'course_id', type: 'uuid' })
  courseId: string;

  /** Price snapshot taken from the course when the order was created (never from the client). */
  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: { to: (v: number) => v, from: (v: string) => Number(v) } })
  amount: number;

  /** Always USD: course prices are in dollars. Kept so settle() can compare it with Bakong's report. */
  @Column({ type: 'varchar', length: 3, default: 'USD' })
  currency: 'USD';

  /** Teacher's share of `amount`, fixed when the order is created (TEACHER_SHARE_RATE at that time). */
  @Column({
    name: 'teacher_amount',
    type: 'numeric',
    precision: 12,
    scale: 2,
    nullable: true,
    transformer: { to: (v: number | null) => v, from: (v: string | null) => (v === null ? null : Number(v)) },
  })
  teacherAmount: number | null;

  /** Version of the purchase terms the student accepted (TERMS_VERSION). */
  @Column({ name: 'terms_version', type: 'varchar', length: 20, nullable: true })
  termsVersion: string | null;

  /** Our order reference embedded in the QR (KHQR bill number, max 25 chars). */
  @Index({ unique: true })
  @Column({ name: 'bill_number', type: 'varchar', length: 25 })
  billNumber: string;

  @Column({ type: 'text' })
  qr: string;

  /** md5 of the QR string; the key for Bakong's check_transaction_by_md5. */
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  md5: string;

  @Column({ type: 'varchar', length: 16, default: 'pending' })
  status: PaymentOrderStatus;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'terms_accepted_at', type: 'timestamptz' })
  termsAcceptedAt: Date;

  /** Number of Bakong API calls made for this order (auto + manual + final). */
  @Column({ name: 'check_count', type: 'int', default: 0 })
  checkCount: number;

  @Column({ name: 'manual_check_count', type: 'int', default: 0 })
  manualCheckCount: number;

  @Column({ name: 'last_checked_at', type: 'timestamptz', nullable: true })
  lastCheckedAt: Date | null;

  /** Set once the automatic check ~30s after creation has run. */
  @Column({ name: 'auto_checked_at', type: 'timestamptz', nullable: true })
  autoCheckedAt: Date | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt: Date | null;

  /** Bakong transaction hash; unique so one payment can never settle two orders. */
  @Index({ unique: true, where: 'bakong_hash IS NOT NULL' })
  @Column({ name: 'bakong_hash', type: 'varchar', length: 128, nullable: true })
  bakongHash: string | null;

  @Column({ name: 'from_account_id', type: 'varchar', length: 64, nullable: true })
  fromAccountId: string | null;

  /** Why the order needs review, for the operator. */
  @Column({ name: 'review_note', type: 'text', nullable: true })
  reviewNote: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;
}
