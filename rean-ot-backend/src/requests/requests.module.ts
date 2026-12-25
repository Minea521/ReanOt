import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Request } from '../entities/request.entity';
import { RequestResponse } from '../entities/request-response.entity';
import { Course } from '../entities/course/course.entity';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';
import { InfraModule } from '../infra/infra.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Request, RequestResponse, Course]),
    InfraModule,
  ],
  controllers: [RequestsController],
  providers: [RequestsService],
})
export class RequestsModule {}