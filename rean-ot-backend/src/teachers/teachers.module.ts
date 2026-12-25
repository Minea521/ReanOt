import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Teacher } from '../entities/teacher.entity';
import { Course } from '../entities/course/course.entity';
import { TeachersService } from './teachers.service';
import { TeachersController } from './teachers.controller';
import { InfraModule } from '../infra/infra.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Teacher, Course]),
    InfraModule,
  ],
  providers: [TeachersService],
  controllers: [TeachersController],
  exports: [TeachersService],
})
export class TeachersModule {}