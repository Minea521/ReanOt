import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  TeacherApplication,
  ApplicationStatus,
} from '../entities/teacher-application.entity';
import { User } from '../entities/user.entity';
import { Teacher } from '../entities/teacher.entity';
import { UserRole } from '../common/enums/user-role.enum';
import { MinioInfraService } from '../infra/minio-infra.service';

@Injectable()
export class TeacherApplicationsService {
  constructor(
    @InjectRepository(TeacherApplication)
    private readonly applicationsRepository: Repository<TeacherApplication>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Teacher)
    private readonly teacherRepository: Repository<Teacher>,
    private readonly dataSource: DataSource,
    private readonly minio: MinioInfraService,
  ) {}

  async submitApplication(userId: string, pdfFileKey: string, bio?: string, phone?: string) {
    // The PDF must be one this user uploaded via /storage/presign-upload (applications/<userId>/...).
    if (typeof pdfFileKey !== 'string' || !pdfFileKey.startsWith(`applications/${userId}/`)) {
      throw new BadRequestException('Invalid application document');
    }
    try {
      await this.minio.headObject(pdfFileKey);
    } catch {
      throw new BadRequestException('Application document not found; please upload it again');
    }

    const existingApp = await this.applicationsRepository.findOne({
      where: { userId, status: ApplicationStatus.PENDING },
    });

    if (existingApp) {
      const oldKey = existingApp.pdfFileKey;
      const saved = await this.applicationsRepository.save({
        ...existingApp,
        pdfFileKey,
        bio,
        phone,
      });
      // Resubmitting a pending application replaces its document.
      if (oldKey && oldKey !== pdfFileKey && oldKey.startsWith('applications/')) {
        await this.minio.deleteObject(oldKey);
      }
      return saved;
    }

    const application = this.applicationsRepository.create({
      userId,
      pdfFileKey,
      bio,
      phone,
      status: ApplicationStatus.PENDING,
    });

    return this.applicationsRepository.save(application);
  }

  async getApplications(
    status?: ApplicationStatus,
    search?: string,
  ): Promise<TeacherApplication[]> {
    const query = this.applicationsRepository
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.user', 'user')
      .leftJoinAndSelect('app.reviewer', 'reviewer');

    if (status) {
      query.where('app.status = :status', { status });
    }

    if (search) {
      query.andWhere(
        '(user.name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    return query.orderBy('app.applied_at', 'DESC').getMany();
  }

  async getApplicationById(id: string): Promise<TeacherApplication> {
    const app = await this.applicationsRepository
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.user', 'user')
      .leftJoinAndSelect('app.reviewer', 'reviewer')
      .where('app.id = :id', { id })
      .getOne();

    if (!app) {
      throw new NotFoundException('Application not found');
    }

    return app;
  }

  async approveApplication(
    applicationId: string,
    adminId: string,
  ): Promise<TeacherApplication> {
    const app = await this.getApplicationById(applicationId);

    return await this.dataSource.transaction(async (manager) => {
      app.status = ApplicationStatus.APPROVED;
      app.reviewedAt = new Date();
      app.reviewedBy = adminId;

      // 1. Update user role to teacher
      await manager.update(User, app.userId, {
        role: UserRole.TEACHER,
      });

      // 2. Check if teacher profile already exists (to avoid unique constraint errors)
      const existingTeacher = await manager.findOne(Teacher, {
        where: { userId: app.userId },
      });

      if (!existingTeacher) {
        // 3. Create the actual Teacher Profile
        const teacher = manager.create(Teacher, {
          userId: app.userId,
          bio: app.bio || 'Professional Educator', // Fallback if bio is empty
          phone: app.phone,
        });
        await manager.save(Teacher, teacher);
      }

      // 4. Save the updated application status
      return await manager.save(TeacherApplication, app);
    });
  }

  async rejectApplication(
    applicationId: string,
    adminId: string,
    notes?: string,
  ): Promise<TeacherApplication> {
    const app = await this.getApplicationById(applicationId);

    app.status = ApplicationStatus.REJECTED;
    app.reviewedAt = new Date();
    app.reviewedBy = adminId;
    app.reviewNotes = notes;

    return this.applicationsRepository.save(app);
  }

  async getUserApplication(userId: string): Promise<TeacherApplication | null> {
    return this.applicationsRepository.findOne({
      where: { userId },
      relations: { user: true, reviewer: true },
      order: { appliedAt: 'DESC' },
    });
  }
}
