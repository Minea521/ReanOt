import { Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { EnrollmentsService } from './enrollment.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('enrollments')
@UseGuards(JwtAuthGuard)
export class EnrollmentsController {
  constructor(private readonly enrollments: EnrollmentsService) {}

  @Get('my')
  getMyEnrollments(@CurrentUser() user: User) {
    return this.enrollments.listByUser(user.id);
  }

  @Post(':courseId/enroll')
  enroll(
    @CurrentUser() user: User,
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
  ) {
    return this.enrollments.enroll(user.id, courseId);
  }

  @Get(':courseId/status')
  status(
    @CurrentUser() user: User,
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
  ) {
    return this.enrollments.getStatus(user.id, courseId);
  }
}