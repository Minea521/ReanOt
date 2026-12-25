// import { Module, forwardRef } from '@nestjs/common';
// import { TypeOrmModule } from '@nestjs/typeorm';
// import { Course } from '../entities/course.entity';
// import { Teacher } from '../entities/teacher.entity';
// import { CoursesService } from './courses.service';
// import { CoursesController } from './courses.controller';
// import { AuthModule } from '../auth/auth.module';
// import { RolesGuard } from '../common/guards/roles.guard';

// @Module({
//   imports: [
//     TypeOrmModule.forFeature([Course, Teacher]),
//     forwardRef(() => AuthModule),
//   ],
//   controllers: [CoursesController],
//   providers: [CoursesService, RolesGuard, UserThrottlerGuard],
//   exports: [CoursesService],
// })
// export class CoursesModule {}

import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Course } from '../entities/course/course.entity';
import { Teacher } from '../entities/teacher.entity';
import { CourseLesson } from '../entities/course/course-lesson.entity';
import { CourseModule } from '../entities/course/course-module.entity';
import { CourseResource } from '../entities/course/course-resource.entity';
import { CourseReview } from '../entities/course/course-review.entity';
import { LessonProgress } from '../entities/course/lesson-progress.entity';
import { Enrollment } from '../entities/enrollment.entity';
import { CoursesService } from './courses.service';
import { CoursesController } from './courses.controller';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../common/guards/roles.guard';
import {  InfraModule } from '../infra/infra.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { UserThrottlerGuard } from '../common/guards/user-throttler.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      Teacher,
      CourseLesson,
      CourseModule,
      CourseResource,
      CourseReview,
      LessonProgress,
      Enrollment,
    ]),
    InfraModule,
    // Only applied where UserThrottlerGuard is used (lesson media/learning routes), not globally.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
    forwardRef(() => AuthModule),
  ],
  controllers: [CoursesController],
  providers: [CoursesService, RolesGuard, UserThrottlerGuard],
  exports: [CoursesService],
})
export class CoursesModule {}
