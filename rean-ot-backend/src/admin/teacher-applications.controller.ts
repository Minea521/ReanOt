import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TeacherApplicationsService } from './teacher-applications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';
import { ApplicationStatus } from '../entities/teacher-application.entity';
import { MinioInfraService } from '../infra/minio-infra.service';
import { UsersService } from '../users/users.service';

@Controller('teacher-applications')
export class TeacherApplicationsController {
  constructor(
    private readonly service: TeacherApplicationsService,
    private readonly minioService: MinioInfraService,
    private readonly usersService: UsersService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async submitApplication(
    @CurrentUser() user: User,
    @Body() dto: { pdfFileKey: string; bio?: string; phone?: string },
  ) {
    return this.service.submitApplication(
      user.id,
      dto.pdfFileKey,
      dto.bio,
      dto.phone,
    );
  }

  @Get('my-application')
  @UseGuards(JwtAuthGuard)
  async getMyApplication(@CurrentUser() user: User) {
    const app = await this.service.getUserApplication(user.id);
    if (!app) {
      return { message: 'No application found' };
    }

    const downloadUrl = await this.minioService.getPresignedGetUrl(app.pdfFileKey);

    return {
      ...app,
      user: app.user ? await this.usersService.sanitizeUser(app.user) : undefined,
      downloadUrl,
    };
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getApplications(
    @Query('status') status?: ApplicationStatus,
    @Query('search') search?: string,
  ) {
    const apps = await this.service.getApplications(status, search);

    return await Promise.all(apps.map(async app => ({
      ...app,
      user: app.user ? await this.usersService.sanitizeUser(app.user) : undefined,
      bioSnippet: app.bio ? (app.bio.substring(0, 100) + '...') : '',
    })));
  }

  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getApplicationById(@Param('id', new ParseUUIDPipe()) id: string) {
    const app = await this.service.getApplicationById(id);

    const downloadUrl = await this.minioService.getPresignedGetUrl(app.pdfFileKey);

    return {
      ...app,
      user: app.user ? await this.usersService.sanitizeUser(app.user) : undefined,
      downloadUrl,
    };
  }

  @Patch('admin/:id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async approveApplication(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() admin: User,
  ) {
    return this.service.approveApplication(id, admin.id);
  }

  @Patch('admin/:id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async rejectApplication(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() admin: User,
    @Body() dto: { notes?: string },
  ) {
    return this.service.rejectApplication(id, admin.id, dto.notes);
  }
}