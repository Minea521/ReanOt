// rean-ot-backend/src/infra/storage.controller.ts
import { Controller, Get, Post, Query, UseGuards, BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';
import { MinioInfraService } from './minio-infra.service';
import { StorageCleanupService } from './storage-cleanup.service';

/**
 * What browsers may upload directly with a presigned URL. Everything else (course videos, PDFs,
 * thumbnails, resources) goes through the backend's own upload endpoints.
 * The key is always chosen here, under the caller's own folder, so nobody can overwrite other files.
 */
const UPLOAD_RULES = {
  avatars: { types: { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }, maxBytes: 2 * 1024 * 1024 },
  applications: { types: { 'application/pdf': 'pdf' }, maxBytes: 10 * 1024 * 1024 },
} as const;

type UploadCategory = keyof typeof UPLOAD_RULES;

@Controller('storage')
@UseGuards(JwtAuthGuard)
export class StorageController {
  constructor(
    private readonly minioService: MinioInfraService,
    private readonly cleanup: StorageCleanupService,
  ) {}

  @Get('presign-upload')
  async getUploadUrl(
    @CurrentUser() user: User,
    @Query('category') category: string,
    @Query('contentType') contentType: string,
    @Query('size') size: string,
  ) {
    const rules = UPLOAD_RULES[category as UploadCategory];
    if (!rules) {
      throw new BadRequestException('Unknown upload category');
    }
    const ext = (rules.types as Record<string, string>)[contentType];
    if (!ext) {
      throw new BadRequestException(`File type not allowed. Allowed: ${Object.keys(rules.types).join(', ')}`);
    }
    const bytes = Number(size);
    if (!Number.isInteger(bytes) || bytes <= 0) {
      throw new BadRequestException('Missing or invalid file size');
    }
    if (bytes > rules.maxBytes) {
      throw new BadRequestException(`File too large (max ${Math.round(rules.maxBytes / 1024 / 1024)}MB)`);
    }

    const key = `${category}/${user.id}/${randomUUID()}.${ext}`;
    // 10 minutes is plenty for a single small upload; the size is fixed in the signature.
    const uploadUrl = await this.minioService.getPresignedPutUrl(key, contentType, 600, bytes);
    return { uploadUrl, key };
  }

  @Get('view-document')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async getDownloadUrl(@Query('key') key: string) {
    if (!key) {
      throw new BadRequestException('Missing file key parameter');
    }

    const downloadUrl = await this.minioService.getPresignedGetUrl(key);
    return { downloadUrl };
  }

  /** Admin: storage usage and how much is orphaned (not referenced by any course, lesson, user, ...). */
  @Get('admin/report')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  report() {
    return this.cleanup.run(false);
  }

  /** Admin: deletes orphaned files older than 24h. Run the report first to see what would go. */
  @Post('admin/cleanup')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  runCleanup() {
    return this.cleanup.run(true);
  }
}
