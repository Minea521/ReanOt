import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TeacherApplication } from '../entities/teacher-application.entity';
import { User } from '../entities/user.entity';
import { TeacherApplicationsService } from './teacher-applications.service';
import { TeacherApplicationsController } from './teacher-applications.controller';
import { Teacher } from '../entities/teacher.entity';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([TeacherApplication, User, Teacher]),
    forwardRef(() => UsersModule),
  ],
  controllers: [TeacherApplicationsController],
  providers: [TeacherApplicationsService],
  exports: [TeacherApplicationsService],
})
export class AdminModule {}
