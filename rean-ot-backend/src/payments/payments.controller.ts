import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { UserThrottlerGuard } from '../common/guards/user-throttler.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';
import { PaymentsService } from './payments.service';
import { TeacherEarningsService } from './teacher-earnings.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Controller('payments')
@UseGuards(JwtAuthGuard, UserThrottlerGuard)
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly earnings: TeacherEarningsService,
  ) {}

  /** Creates (or reuses) a KHQR order for a course. Price always comes from the DB. */
  @Post('orders')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  create(@CurrentUser() user: User, @Body() dto: CreateOrderDto) {
    return this.payments.createOrder(user.id, dto.courseId);
  }

  /** Order status from our DB only; the checkout page polls this. */
  @Get('orders/:id')
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  get(@CurrentUser() user: User, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.payments.getOrder(user.id, id);
  }

  /** "I've paid": triggers one Bakong check (cooldown + per-order cap in the service). */
  @Post('orders/:id/check')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  check(@CurrentUser() user: User, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.payments.checkNow(user.id, id);
  }

  /** Dev only: 404 unless PAYMENT_FAKE_MODE=true (and never in production). */
  @Post('orders/:id/dev/simulate-paid')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  simulatePaid(@CurrentUser() user: User, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.payments.simulatePaid(user.id, id);
  }

  /** Earnings summary, chart data and recent sales for the teacher's own courses. */
  @Get('teacher/earnings')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TEACHER)
  teacherEarnings(@CurrentUser() user: User) {
    return this.earnings.getForTeacher(user.id);
  }

  /** Today's Bakong API usage, for the admin. */
  @Get('admin/bakong-usage')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  usage() {
    return this.payments.usageToday();
  }
}
