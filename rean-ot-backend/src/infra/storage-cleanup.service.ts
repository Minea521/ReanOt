import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { MinioInfraService } from './minio-infra.service';

/** Every database column that points at a stored file. Add new ones here. */
const FILE_REFERENCES = [
  'SELECT avatar AS key FROM users',
  'SELECT preview_video_key AS key FROM courses',
  'SELECT thumbnail_image_key AS key FROM courses',
  'SELECT video_object_key AS key FROM course_lessons',
  'SELECT pdf_object_key AS key FROM course_lessons',
  'SELECT object_key AS key FROM course_resources',
  'SELECT pdf_file_key AS key FROM teacher_applications',
];

/** Files younger than this are never treated as orphans (an upload may still be in progress). */
const MIN_AGE_MS = 24 * 60 * 60 * 1000;

export type StorageReport = {
  totalFiles: number;
  totalBytes: number;
  /** Usage per top-level folder (avatars, courses, applications, ...). */
  byFolder: Record<string, { files: number; bytes: number }>;
  orphanFiles: number;
  orphanBytes: number;
  /** Up to 50 orphan keys, for a quick look before deleting. */
  orphanSample: string[];
  deleted: number;
};

/**
 * Finds stored files that no database row points to any more (left over from deleted courses,
 * replaced uploads, abandoned uploads, ...) and optionally deletes them.
 */
@Injectable()
export class StorageCleanupService {
  private readonly logger = new Logger(StorageCleanupService.name);

  constructor(
    private readonly minio: MinioInfraService,
    @InjectDataSource() private readonly db: DataSource,
  ) {}

  async run(deleteOrphans: boolean): Promise<StorageReport> {
    const referenced = await this.referencedKeys();
    const cutoff = Date.now() - MIN_AGE_MS;
    const report: StorageReport = {
      totalFiles: 0,
      totalBytes: 0,
      byFolder: {},
      orphanFiles: 0,
      orphanBytes: 0,
      orphanSample: [],
      deleted: 0,
    };
    const orphans: string[] = [];

    for await (const page of this.minio.listPages()) {
      for (const o of page) {
        report.totalFiles++;
        report.totalBytes += o.size;
        const folder = o.key.split('/')[0] || '(root)';
        const f = (report.byFolder[folder] ??= { files: 0, bytes: 0 });
        f.files++;
        f.bytes += o.size;

        const oldEnough = (o.lastModified?.getTime() ?? 0) < cutoff;
        if (!referenced.has(o.key) && oldEnough) {
          report.orphanFiles++;
          report.orphanBytes += o.size;
          if (report.orphanSample.length < 50) report.orphanSample.push(o.key);
          orphans.push(o.key);
        }
      }
    }

    if (deleteOrphans) {
      for (const key of orphans) {
        await this.minio.deleteObject(key);
        report.deleted++;
      }
      this.logger.warn(`Storage cleanup deleted ${report.deleted} orphan files (${report.orphanBytes} bytes)`);
    }
    return report;
  }

  private async referencedKeys(): Promise<Set<string>> {
    const set = new Set<string>();
    for (const sql of FILE_REFERENCES) {
      const rows: { key: string | null }[] = await this.db.query(sql);
      for (const r of rows) {
        const k = r.key?.trim();
        if (k) set.add(k);
      }
    }
    return set;
  }
}
