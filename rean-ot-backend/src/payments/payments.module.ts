import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { PaymentOrder } from '../entities/payment-order.entity';
import { BakongApiUsage } from '../entities/bakong-api-usage.entity';
import { Course } from '../entities/course/course.entity';
import { Enrollment } from '../entities/enrollment.entity';
import { User } from '../entities/user.entity';
import { UserThrottlerGuard } from '../common/guards/user-throttler.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { TeacherEarningsService } from './teacher-earnings.service';
import { BakongClient } from './bakong.client';

@Module({
  imports: [
    TypeOrmModule.forFeature([PaymentOrder, BakongApiUsage, Course, Enrollment, User]),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService, TeacherEarningsService, BakongClient, UserThrottlerGuard, RolesGuard],
})
export class PaymentsModule {}
