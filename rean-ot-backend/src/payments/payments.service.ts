import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, LessThanOrEqual, MoreThan, Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { BakongKHQR, IndividualInfo, khqrData } from 'bakong-khqr';
import { PaymentOrder } from '../entities/payment-order.entity';
import { Course } from '../entities/course/course.entity';
import { Enrollment } from '../entities/enrollment.entity';
import { User } from '../entities/user.entity';
import { AlertService } from '../infra/alert.service';
import { ResendInfraService } from '../infra/resend-infra.service';
import { BakongClient, CheckResult } from './bakong.client';
import { TEACHER_SHARE_RATE, TERMS_VERSION } from '../common/terms';

/** Automatic check this long after the QR is shown. */
const AUTO_CHECK_AFTER_MS = 30_000;
/** Final check this long after the QR expires (covers payments made right before expiry). */
const FINAL_CHECK_GRACE_MS = 60_000;
/** Minimum gap between "I've paid" checks for one order. */
const MANUAL_CHECK_COOLDOWN_MS = 15_000;
const MAX_MANUAL_CHECKS_PER_ORDER = 3;
/** Caps per user per 24h, so one account can't burn the shared daily Bakong budget. */
const MAX_ORDERS_PER_USER_PER_DAY = 5;
const SCHEDULER_INTERVAL_MS = 10_000;

@Injectable()
export class PaymentsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly ttlMs: number;
  /** Public site address for links in emails (FRONTEND_URL); links are left out when unset. */
  private readonly frontendUrl?: string;
  private readonly merchantName: string;
  private readonly merchantCity: string;
  private timer?: NodeJS.Timeout;
  private ticking = false;

  constructor(
    @InjectRepository(PaymentOrder) private readonly orders: Repository<PaymentOrder>,
    @InjectRepository(Course) private readonly courses: Repository<Course>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly db: DataSource,
    private readonly bakong: BakongClient,
    private readonly alerts: AlertService,
    private readonly mail: ResendInfraService,
    config: ConfigService,
  ) {
    this.frontendUrl = config.get<string>('FRONTEND_URL')?.trim().replace(/\/+$/, '') || undefined;
    this.ttlMs = Number(config.get('PAYMENT_QR_TTL_MINUTES') ?? 10) * 60_000;
    // KHQR limits: merchant name 25 chars, city 15.
    this.merchantName = (config.get<string>('BAKONG_MERCHANT_NAME') || 'Rean-ot').slice(0, 25);
    this.merchantCity = (config.get<string>('BAKONG_MERCHANT_CITY') || 'Phnom Penh').slice(0, 15);
  }

  onModuleInit() {
    this.timer = setInterval(() => void this.tick(), SCHEDULER_INTERVAL_MS);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  // ---------------------------------------------------------------- orders

  async createOrder(userId: string, courseId: string) {
    if (!this.bakong.configured) {
      throw new ServiceUnavailableException('Payments are not available right now');
    }
    const course = await this.courses.findOne({ where: { id: courseId } });
    if (!course || course.status !== 'published') {
      throw new NotFoundException('Course not found');
    }
    if (!(course.price > 0)) {
      throw new BadRequestException('This course is free; enroll directly');
    }
    if (course.teacherId === userId) {
      throw new BadRequestException('You cannot buy your own course');
    }
    if (await this.db.getRepository(Enrollment).exists({ where: { userId, courseId } })) {
      throw new ConflictException('You are already enrolled in this course');
    }

    // Reuse a still-valid QR instead of issuing a new one (avoids double payments and QR spam).
    const open = await this.orders.findOne({
      where: { userId, courseId, status: 'pending', expiresAt: MoreThan(new Date()) },
      order: { createdAt: 'DESC' },
    });
    if (open) return this.toView(open, course);

    const recent = await this.orders.count({
      where: { userId, createdAt: MoreThan(new Date(Date.now() - 86_400_000)) },
    });
    if (recent >= MAX_ORDERS_PER_USER_PER_DAY) {
      throw new HttpException('Too many payment attempts today. Please try again tomorrow.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const currency = 'USD' as const;
    const amount = Math.round(course.price * 100) / 100;
    const expiresAt = new Date(Date.now() + this.ttlMs);
    const billNumber = `RO${randomBytes(6).toString('hex').toUpperCase()}`;

    const result = new BakongKHQR().generateIndividual(
      new IndividualInfo(this.bakong.accountId!, this.merchantName, this.merchantCity, {
        currency: khqrData.currency.usd,
        amount,
        billNumber,
        expirationTimestamp: expiresAt.getTime(),
        accountInformation: this.bakong.accountInfo,
        acquiringBank: this.bakong.acquiringBank,
      }),
    );
    if (result.status.code !== 0 || !result.data) {
      this.logger.error(`KHQR generation failed: ${result.status.errorCode} ${result.status.message}`);
      throw new ServiceUnavailableException('Could not create a payment QR');
    }

    const order = await this.orders.save(
      this.orders.create({
        userId,
        courseId,
        amount,
        currency,
        teacherAmount: Math.round(amount * TEACHER_SHARE_RATE * 100) / 100,
        termsVersion: TERMS_VERSION,
        billNumber,
        qr: result.data.qr,
        md5: result.data.md5,
        status: 'pending',
        expiresAt,
        termsAcceptedAt: new Date(),
      }),
    );
    return this.toView(order, course);
  }

  /** Status from our DB only (no Bakong call), safe for frequent polling. */
  async getOrder(userId: string, orderId: string) {
    const order = await this.findOwnOrder(userId, orderId);
    return this.toView(order);
  }

  /** "I've paid": one Bakong check, rate-limited per order. */
  async checkNow(userId: string, orderId: string) {
    const order = await this.findOwnOrder(userId, orderId);
    if (order.status !== 'pending') return this.toView(order);

    const sinceLast = order.lastCheckedAt ? Date.now() - order.lastCheckedAt.getTime() : Infinity;
    if (sinceLast < MANUAL_CHECK_COOLDOWN_MS || order.manualCheckCount >= MAX_MANUAL_CHECKS_PER_ORDER) {
      // Not an error: the automatic checks will still confirm the payment.
      return this.toView(order);
    }

    // Claim the manual check atomically so double-clicks can't both call Bakong.
    const claimed = await this.orders
      .createQueryBuilder()
      .update()
      .set({ manualCheckCount: () => 'manual_check_count + 1', lastCheckedAt: new Date() })
      .where('id = :id AND status = :status AND manual_check_count < :max', {
        id: order.id,
        status: 'pending',
        max: MAX_MANUAL_CHECKS_PER_ORDER,
      })
      .andWhere('(last_checked_at IS NULL OR last_checked_at < :cutoff)', {
        cutoff: new Date(Date.now() - MANUAL_CHECK_COOLDOWN_MS),
      })
      .execute();
    if (claimed.affected) {
      await this.runCheck(order);
    }
    return this.toView(await this.orders.findOneByOrFail({ id: order.id }));
  }

  /** Dev only (fake mode): pretend the order was paid, then run a normal check. */
  async simulatePaid(userId: string, orderId: string) {
    if (!this.bakong.fake) throw new NotFoundException();
    const order = await this.findOwnOrder(userId, orderId);
    this.bakong.simulatePaid(order.md5, order.amount, order.currency);
    if (order.status === 'pending') await this.runCheck(order);
    return this.toView(await this.orders.findOneByOrFail({ id: order.id }));
  }

  usageToday() {
    return this.bakong.usageToday();
  }

  private async findOwnOrder(userId: string, orderId: string) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    // Same 404 for "doesn't exist" and "not yours", so order ids can't be probed.
    if (!order || order.userId !== userId) throw new NotFoundException('Order not found');
    return order;
  }

  private async toView(order: PaymentOrder, course?: Course) {
    const c = course ?? (await this.courses.findOne({ where: { id: order.courseId } }));
    const qrLive = order.status === 'pending' && order.expiresAt.getTime() > Date.now();
    const nextCheck = order.lastCheckedAt ? order.lastCheckedAt.getTime() + MANUAL_CHECK_COOLDOWN_MS : 0;
    return {
      id: order.id,
      courseId: order.courseId,
      courseTitle: c?.title ?? '',
      amount: order.amount,
      currency: order.currency,
      billNumber: order.billNumber,
      merchantName: this.merchantName,
      status: order.status,
      // The QR is only handed out while it can still be paid.
      qr: qrLive ? order.qr : null,
      expiresAt: order.expiresAt.toISOString(),
      /** Pending but past expiry: waiting for the final check. */
      verifying: order.status === 'pending' && !qrLive,
      canCheckNow:
        order.status === 'pending' &&
        order.manualCheckCount < MAX_MANUAL_CHECKS_PER_ORDER &&
        Date.now() >= nextCheck,
      nextCheckAt: nextCheck ? new Date(nextCheck).toISOString() : null,
      fake: this.bakong.fake,
    };
  }

  // ---------------------------------------------------------------- checks

  /** Background loop: the 30s auto check, and the final check after expiry. */
  private async tick() {
    if (this.ticking || !this.bakong.configured) return;
    this.ticking = true;
    try {
      const now = Date.now();
      const autoDue = await this.orders.find({
        where: {
          status: 'pending',
          autoCheckedAt: IsNull(),
          createdAt: LessThanOrEqual(new Date(now - AUTO_CHECK_AFTER_MS)),
          expiresAt: MoreThan(new Date(now)),
        },
        take: 20,
      });
      for (const order of autoDue) {
        await this.orders.update({ id: order.id }, { autoCheckedAt: new Date() });
        // Skip if the student already checked in the last few seconds.
        if (order.lastCheckedAt && now - order.lastCheckedAt.getTime() < MANUAL_CHECK_COOLDOWN_MS) continue;
        await this.runCheck(order);
      }

      const finalDue = await this.orders.find({
        where: { status: 'pending', expiresAt: LessThanOrEqual(new Date(now - FINAL_CHECK_GRACE_MS)) },
        take: 20,
      });
      for (const order of finalDue) {
        const result = await this.runCheck(order);
        if (result.kind === 'not_found' || result.kind === 'failed') {
          await this.orders.update({ id: order.id, status: 'pending' }, { status: 'expired' });
        }
        // quota/auth/network errors: stay pending and retry on a later tick (e.g. after the daily reset).
        if (result.kind === 'quota' || result.kind === 'auth_error') break;
      }
    } catch (e) {
      this.logger.error(`Payment scheduler error: ${e instanceof Error ? e.message : e}`);
    } finally {
      this.ticking = false;
    }
  }

  private async runCheck(order: PaymentOrder): Promise<CheckResult> {
    const result = await this.bakong.checkByMd5(order.md5);
    if (result.kind !== 'quota') {
      await this.orders.update(
        { id: order.id },
        { checkCount: () => 'check_count + 1', lastCheckedAt: new Date() } as never,
      );
    }
    if (result.kind === 'paid') {
      await this.settle(order, result.tx);
    } else if (result.kind === 'error') {
      this.logger.warn(`Bakong check failed for order ${order.id}: ${result.message}`);
    }
    return result;
  }

  /** Marks the order paid and enrolls the user, but only if the payment matches the order exactly. */
  private async settle(order: PaymentOrder, tx: { hash: string; fromAccountId: string; toAccountId: string; currency: string; amount: number }) {
    const problems: string[] = [];
    if (tx.toAccountId !== this.bakong.accountId) problems.push(`paid to ${tx.toAccountId}, expected ${this.bakong.accountId}`);
    if (tx.currency.toUpperCase() !== order.currency) problems.push(`currency ${tx.currency}, expected ${order.currency}`);
    if (Math.round(tx.amount * 100) !== Math.round(order.amount * 100)) problems.push(`amount ${tx.amount}, expected ${order.amount}`);
    if (!tx.hash) problems.push('missing transaction hash');

    if (problems.length) {
      await this.orders.update(
        { id: order.id, status: 'pending' },
        { status: 'review', reviewNote: problems.join('; '), bakongHash: tx.hash || null, fromAccountId: tx.fromAccountId || null },
      );
      void this.alerts.send('error', 'Payment needs review: it does not match the order', {
        fields: [
          { label: 'Problem', value: problems.join('; ') },
          { label: 'Order', value: order.billNumber, code: true },
        ],
      });
      return;
    }

    let duplicate = false;
    try {
      await this.db.transaction(async (m) => {
        // Conditional update: only one caller can move pending -> paid.
        const res = await m.update(
          PaymentOrder,
          { id: order.id, status: 'pending' },
          { status: 'paid', paidAt: new Date(), bakongHash: tx.hash, fromAccountId: tx.fromAccountId },
        );
        if (!res.affected) return;
        const already = await m.exists(Enrollment, { where: { userId: order.userId, courseId: order.courseId } });
        if (already) {
          // Not counted as a sale: the money has to be refunded.
          duplicate = true;
          await m.update(PaymentOrder, { id: order.id }, { status: 'review', reviewNote: 'Paid but already enrolled: refund needed' });
          return;
        }
        await m.insert(Enrollment, { userId: order.userId, courseId: order.courseId });
        await m.increment(Course, { id: order.courseId }, 'studentCount', 1);
        await m.increment(Course, { id: order.courseId }, 'totalEarnings', order.amount);
        const teacherAmount = order.teacherAmount ?? Math.round(order.amount * TEACHER_SHARE_RATE * 100) / 100;
        await m.increment(Course, { id: order.courseId }, 'teacherEarnings', teacherAmount);
      });
    } catch (e) {
      // e.g. the same Bakong hash already settled another order (unique index).
      await this.orders.update({ id: order.id, status: 'pending' }, { status: 'review', reviewNote: `settle failed: ${e instanceof Error ? e.message : e}` });
      void this.alerts.send('error', 'Payment could not be settled and needs review', {
        fields: [{ label: 'Order', value: order.billNumber, code: true }],
      });
      return;
    }

    const who = await this.describeOrder(order);
    const usd = (n: number) => `$${n.toFixed(2)}`;
    if (duplicate) {
      void this.alerts.send('warn', 'Refund needed: student was already enrolled', {
        icon: '↩️',
        fields: [
          { label: 'Student', value: who.buyerLabel },
          { label: 'Course', value: who.course },
          { label: 'Paid', value: usd(order.amount) },
          { label: 'Order', value: order.billNumber, code: true },
        ],
      });
    } else {
      const teacherAmount = order.teacherAmount ?? Math.round(order.amount * TEACHER_SHARE_RATE * 100) / 100;
      const sharePct = Math.round(TEACHER_SHARE_RATE * 100);
      void this.alerts.send('info', 'New purchase', {
        icon: '💰',
        fields: [
          { label: 'Student', value: who.buyerLabel },
          { label: 'Course', value: who.course },
          { label: 'Teacher', value: who.teacherLabel },
          { label: 'Price', value: usd(order.amount) },
          { label: `Teacher share (${sharePct}%)`, value: usd(teacherAmount) },
          { label: `Platform (${100 - sharePct}%)`, value: usd(Math.round((order.amount - teacherAmount) * 100) / 100) },
          { label: 'Order', value: order.billNumber, code: true },
        ],
      });

      // Emails run in the background and never throw; a failed email must not affect the sale.
      const paidAt = new Date();
      if (who.buyerEmail) {
        void this.mail.sendPurchaseReceipt(who.buyerEmail, {
          buyerName: who.buyerName,
          courseTitle: who.course,
          teacherName: who.teacherName,
          amount: order.amount,
          billNumber: order.billNumber,
          paidAt,
          courseUrl: this.frontendUrl ? `${this.frontendUrl}/lesson/${order.courseId}` : undefined,
        });
      }
      if (who.teacherEmail) {
        void this.mail.sendSaleNotification(who.teacherEmail, {
          teacherName: who.teacherName,
          buyerName: who.buyerName,
          courseTitle: who.course,
          amount: order.amount,
          teacherAmount,
          sharePct,
          billNumber: order.billNumber,
          paidAt,
          earningsUrl: this.frontendUrl ? `${this.frontendUrl}/teacher/earnings` : undefined,
        });
      }
    }
  }

  /** Buyer, teacher and course details for alerts and emails; falls back to ids so an alert is never lost. */
  private async describeOrder(order: PaymentOrder) {
    const fallback = {
      buyerName: 'Student',
      buyerEmail: null as string | null,
      buyerLabel: `user ${order.userId}`,
      course: `course ${order.courseId}`,
      teacherName: 'Teacher',
      teacherEmail: null as string | null,
      teacherLabel: 'unknown',
    };
    try {
      const [buyer, course] = await Promise.all([
        this.users.findOne({ where: { id: order.userId }, select: { id: true, name: true, email: true } }),
        this.courses.findOne({ where: { id: order.courseId }, select: { id: true, title: true, teacherName: true, teacherId: true } }),
      ]);
      const teacher = course?.teacherId
        ? await this.users.findOne({ where: { id: course.teacherId }, select: { id: true, name: true, email: true } })
        : null;
      const teacherName = teacher?.name || course?.teacherName || fallback.teacherName;
      return {
        buyerName: buyer?.name || fallback.buyerName,
        buyerEmail: buyer?.email ?? null,
        buyerLabel: buyer ? `${buyer.name} (${buyer.email})` : fallback.buyerLabel,
        course: course?.title ?? fallback.course,
        teacherName,
        teacherEmail: teacher?.email ?? null,
        teacherLabel: teacher ? `${teacherName} (${teacher.email})` : teacherName,
      };
    } catch {
      return fallback;
    }
  }
}
