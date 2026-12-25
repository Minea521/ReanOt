import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { Course } from '../entities/course/course.entity';
import { Teacher } from '../entities/teacher.entity';
import { User } from '../entities/user.entity';
import { CourseLesson } from '../entities/course/course-lesson.entity';
import { CourseModule } from '../entities/course/course-module.entity';
import { CourseResource } from '../entities/course/course-resource.entity';
import { CourseReview } from '../entities/course/course-review.entity';
import { LessonProgress } from '../entities/course/lesson-progress.entity';
import { Enrollment } from '../entities/enrollment.entity';
import { QueryCoursesDto } from './dto/query-courses.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { CreateCourseReviewDto } from './dto/create-course-review.dto';
import { MinioInfraService } from '../infra/minio-infra.service';
import type { Request, Response } from 'express';
// Commented out to avoid requiring @smithy/util-stream during development.
/** Teachers may change a course price at most once per this period. */
const PRICE_CHANGE_COOLDOWN_MS = 24 * 60 * 60 * 1000;
// import { sdkStreamMixin } from '@smithy/util-stream';
import { Readable } from 'stream';
import { SaveQuizDto } from './dto/create-quiz.dto';
import { TERMS_VERSION } from '../common/terms';
import { SaveModuleDto } from './dto/course-module.dto';

@Injectable()
export class CoursesService implements OnApplicationBootstrap {
  private readonly logger = new Logger(CoursesService.name);

  constructor(
    @InjectRepository(Course)
    private readonly courses: Repository<Course>,
    @InjectRepository(Teacher)
    private readonly teachers: Repository<Teacher>,
    @InjectRepository(CourseLesson)
    private readonly lessons: Repository<CourseLesson>,
    @InjectRepository(CourseModule)
    private readonly modules: Repository<CourseModule>,
    @InjectRepository(CourseResource)
    private readonly resources: Repository<CourseResource>,
    @InjectRepository(CourseReview)
    private readonly reviews: Repository<CourseReview>,
    @InjectRepository(LessonProgress)
    private readonly progress: Repository<LessonProgress>,
    @InjectRepository(Enrollment)
    private readonly enrollments: Repository<Enrollment>,
    private readonly minio: MinioInfraService,
  ) {}

  async onApplicationBootstrap() {
    await this.backfillLessonModules();
  }

  /**
   * One-time migration for lessons created before modules existed: puts every
   * module-less lesson into its course's first module (creating one if needed).
   * Only fills in module_id, never deletes. Idempotent; safe to remove once every DB has run it.
   */
  private async backfillLessonModules() {
    const rows = await this.lessons
      .createQueryBuilder('l')
      .select('DISTINCT l.course_id', 'courseId')
      .where('l.module_id IS NULL')
      .getRawMany<{ courseId: string }>();
    for (const { courseId } of rows) {
      const target =
        (await this.modules.findOne({
          where: { courseId },
          order: { sortOrder: 'ASC' },
        })) ??
        (await this.modules.save(
          this.modules.create({ courseId, title: 'Course Content', sortOrder: 0 }),
        ));
      await this.lessons.update(
        { courseId, moduleId: IsNull() },
        { moduleId: target.id },
      );
    }
    if (rows.length) {
      this.logger.log(`Backfilled lesson modules for ${rows.length} course(s)`);
    }
  }

  /** Modules in order (free module first), plus lessons ordered by module then by position within it. */
  private async loadCurriculum(courseId: string) {
    const [allModules, lessonRows] = await Promise.all([
      this.modules.find({ where: { courseId }, order: { sortOrder: 'ASC' } }),
      this.lessons.find({ where: { courseId }, order: { sortOrder: 'ASC' } }),
    ]);
    const moduleRows = [
      ...allModules.filter((m) => m.isFree),
      ...allModules.filter((m) => !m.isFree),
    ];
    const rank = new Map(moduleRows.map((m, i) => [m.id, i]));
    // Lessons without a module (shouldn't exist after backfill) sort last.
    const lessonsInOrder = [...lessonRows].sort(
      (a, b) =>
        (rank.get(a.moduleId ?? '') ?? moduleRows.length) -
        (rank.get(b.moduleId ?? '') ?? moduleRows.length),
    );
    return { moduleRows, lessonsInOrder };
  }

  private toModuleRow(m: CourseModule) {
    return { id: m.id, title: m.title, sortOrder: m.sortOrder, isFree: m.isFree };
  }

  async findAll(dto: QueryCoursesDto) {
    const limit = dto.limit ?? 50;
    const offset = dto.offset ?? 0;
    const qb = this.courses.createQueryBuilder('c').where('c.status = :status', { status: 'published' }).orderBy('c.title', 'ASC');
    if (dto.category) {
      qb.andWhere('c.category = :category', { category: dto.category });
    }
    if (dto.teacherName) {
      qb.andWhere('c.teacherName ILIKE :t', { t: `%${dto.teacherName}%` });
    }
    const [data, total] = await qb
      .skip(offset)
      .take(Math.min(limit, 100))
      .getManyAndCount();
    return {
      data: data.map((c) => this.toListRow(c)),
      total,
      limit,
      offset,
    };
  }

  async findAllAdmin(dto: QueryCoursesDto) {
    const limit = dto.limit ?? 50;
    const offset = dto.offset ?? 0;
    const qb = this.courses.createQueryBuilder('c').orderBy('c.title', 'ASC');
    
    if (dto.category) {
      qb.andWhere('c.category = :category', { category: dto.category });
    }
    if (dto.teacherName) {
      qb.andWhere('c.teacherName ILIKE :t', { t: `%${dto.teacherName}%` });
    }
    
    const [data, total] = await qb
      .skip(offset)
      .take(Math.min(limit, 100))
      .getManyAndCount();
      
    return {
      data: data.map((c) => ({
        ...this.toListRow(c),
      })),
      total,
      limit,
      offset,
    };
  }

  private toListRow(c: Course) {
    const key = c.previewVideoKey?.trim() || '';
    return {
      id: c.id,
      title: c.title,
      teacherName: c.teacherName,
      price: c.price,
      rating: c.rating,
      thumbnailGradient: c.thumbnailGradient,
      duration: c.duration,
      studentCount: c.studentCount,
      category: c.category,
      courseType: c.courseType,
      status: c.status,
      hasPreviewVideo: Boolean(key),
      previewVideoKey: key || undefined,
      hasThumbnailImage: Boolean(c.thumbnailImageKey?.trim()),
    };
  }

  async findByIdOrFail(id: string) {
    const c = await this.courses.findOne({ where: { id } });
    if (!c) {
      throw new NotFoundException('Course not found');
    }
    return c;
  }

  toResponse(c: Course) {
    return {
      id: c.id,
      title: c.title,
      teacher: c.teacherName,
      price: c.price,
      rating: c.rating,
      thumbnailGradient: c.thumbnailGradient,
      duration: c.duration,
      studentCount: c.studentCount,
      category: c.category,
      description: c.description,
      teacherId: c.teacherId,
      courseType: c.courseType,
      status: c.status,
      hasPreviewVideo: Boolean(c.previewVideoKey?.trim()),
      hasThumbnailImage: Boolean(c.thumbnailImageKey?.trim()),
    };
  }

  async findOnePublic(id: string) {
    const c = await this.findByIdOrFail(id);
    const base = this.toResponse(c);
    const teacherProfileId = c.teacherId
      ? (
          await this.teachers.findOne({ where: { userId: c.teacherId } })
        )?.id ?? null
      : null;

    const [{ moduleRows, lessonsInOrder }, resourceRows, reviewRows, reviewCount] =
      await Promise.all([
        this.loadCurriculum(id),
        this.resources.find({
          where: { courseId: id },
          order: { sortOrder: 'ASC' },
        }),
        this.reviews.find({
          where: { courseId: id },
          order: { createdAt: 'DESC' },
          take: 5,
          relations: { user : true },
        }),
        this.reviews.count({ where: { courseId: id } }),
      ]);

    return {
      ...base,
      teacherProfileId,
      reviewCount,
      modules: moduleRows.map((m) => this.toModuleRow(m)),
      lessons: lessonsInOrder.map((l) => ({
        id: l.id,
        moduleId: l.moduleId,
        title: l.title,
        duration: l.duration,
        description: l.description,
        sortOrder: l.sortOrder,
        hasVideo: Boolean(l.videoObjectKey?.trim()),
        hasPdf: Boolean(l.pdfObjectKey?.trim()),
        hasQuiz: Boolean(l.quizData?.questions?.length),
        requiresPrevious: l.requiresPrevious,
      })),
      resources: resourceRows.map((r) => ({
        id: r.id,
        name: r.name,
        sizeLabel: r.sizeLabel,
      })),
      reviews: reviewRows.map((r) => ({
        id: r.id,
        authorName: r.user?.name ?? 'Student',
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async getCourseReviews(courseId: string, limit = 5, offset = 0) {
  const [data, total] = await this.reviews.findAndCount({
    where: { courseId },
    order: { createdAt: 'DESC' },
    take: limit,
    skip: offset,
    relations: { user: true },
  });

  return {
    data: data.map((r) => ({
      id: r.id,
      authorName: r.user?.name ?? 'Student',
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    })),
    total,
    limit,
    offset,
  };
}

  async getPreviewPlaybackUrl(courseId: string) {
    const c = await this.findByIdOrFail(courseId);
    const key = c.previewVideoKey?.trim();
    if (!key) {
      throw new NotFoundException('This course has no preview video');
    }
    try {
      const expires = 3600;
      const url = await this.minio.getPresignedGetUrl(key, expires);
      return { url, expiresIn: expires };
    } catch {
      throw new NotFoundException('Preview playback is not available');
    }
  }

  /**
   * Stream preview MP4 through the API (same origin as the Vue app / nginx proxy).
   * Avoids needing the browser to reach MinIO directly (9002) or presigned cross-origin URLs.
   */
  async pipePreviewVideoStream(
    courseId: string,
    req: Request,
    res: Response,
  ): Promise<void> {
    const c = await this.findByIdOrFail(courseId);
    const key = c.previewVideoKey?.trim();
    if (!key) {
      res.status(404).send('This course has no preview video');
      return;
    }
    const range =
      typeof req.headers.range === 'string' ? req.headers.range : undefined;
    let out;
    try {
      out = await this.minio.getObjectStream(key, range);
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (name === 'NoSuchKey' || name === 'NotFound') {
        res.status(404).send('Preview file not found in storage');
        return;
      }
      res.status(502).send('Preview could not be read from storage');
      return;
    }
    const raw = out.Body;
    if (!raw) {
      res.status(502).send('Invalid preview response from storage');
      return;
    }
    // sdkStreamMixin was previously used here. For development without @smithy,
    // treat the response Body as a Node Readable stream directly.
    const stream = (raw as unknown) as Readable;
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader(
      'Cache-Control',
      'private, max-age=300',
    );
    if (out.ContentType) {
      res.setHeader('Content-Type', out.ContentType);
    } else {
      res.setHeader('Content-Type', 'video/mp4');
    }
    if (out.ContentLength != null) {
      res.setHeader('Content-Length', String(out.ContentLength));
    }
    if (out.ContentRange) {
      res.setHeader('Content-Range', out.ContentRange);
    }
    if (out.ETag) {
      res.setHeader('ETag', out.ETag);
    }
    res.status(out.ContentRange ? 206 : 200);
    stream.on('error', () => {
      if (!res.writableEnded) {
        res.destroy();
      }
    });
    stream.pipe(res);
  }

  /**
   * HEAD for preview stream — browsers and proxies probe with HEAD; without this, Express may stall.
   */
  async headPreviewVideoStream(courseId: string, res: Response): Promise<void> {
    const c = await this.findByIdOrFail(courseId);
    const key = c.previewVideoKey?.trim();
    if (!key) {
      res.status(404).end();
      return;
    }
    try {
      const meta = await this.minio.headObject(key);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader(
        'Cache-Control',
        'private, max-age=300',
      );
      res.setHeader('Content-Type', meta.contentType?.trim() || 'video/mp4');
      if (meta.contentLength != null) {
        res.setHeader('Content-Length', String(meta.contentLength));
      }
      if (meta.etag) {
        res.setHeader('ETag', meta.etag);
      }
      res.status(200).end();
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (name === 'NotFound' || name === 'NoSuchKey') {
        res.status(404).end();
        return;
      }
      res.status(502).end();
    }
  }

  /** Public cover image (same-origin as Vue / nginx). */
  async pipeThumbnailStream(
    courseId: string,
    res: Response,
  ): Promise<void> {
    const c = await this.findByIdOrFail(courseId);
    const key = c.thumbnailImageKey?.trim();
    if (!key) {
      res.status(404).send('This course has no cover image');
      return;
    }
    let out;
    try {
      out = await this.minio.getObjectStream(key);
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (name === 'NoSuchKey' || name === 'NotFound') {
        res.status(404).send('Cover image not found in storage');
        return;
      }
      res.status(502).send('Cover could not be read from storage');
      return;
    }
    const raw = out.Body;
    if (!raw) {
      res.status(502).send('Invalid image response from storage');
      return;
    }
    // sdkStreamMixin was previously used here. For development without @smithy,
    // treat the response Body as a Node Readable stream directly.
    const stream = (raw as unknown) as Readable;
    res.setHeader('Cache-Control', 'public, max-age=600');
    if (out.ContentType) {
      res.setHeader('Content-Type', out.ContentType);
    } else {
      res.setHeader('Content-Type', 'image/jpeg');
    }
    if (out.ContentLength != null) {
      res.setHeader('Content-Length', String(out.ContentLength));
    }
    res.status(200);
    stream.on('error', () => {
      if (!res.writableEnded) {
        res.destroy();
      }
    });
    stream.pipe(res);
  }

  private async isEnrolled(userId: string, courseId: string) {
    return this.enrollments.exists({ where: { userId, courseId } });
  }

  private async assertEnrolled(userId: string, courseId: string) {
    if (!(await this.isEnrolled(userId, courseId))) {
      throw new ForbiddenException('Enroll in this course to access lessons');
    }
  }

  /** Free module of a published course, if it has one. */
  private async findOpenFreeModule(course: Course) {
    if (course.status !== 'published') return null;
    return this.modules.findOne({ where: { courseId: course.id, isFree: true } });
  }

  /**
   * Finds the lesson and checks access: enrolled users get every lesson,
   * other logged-in users only lessons in the free module. Lessons that
   * require the previous one stay closed until it is completed (the owner is exempt).
   */
  private async findAccessibleLesson(userId: string, courseId: string, lessonId: string) {
    const lesson = await this.lessons.findOne({ where: { id: lessonId, courseId } });
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    const course = await this.findByIdOrFail(courseId);
    if (!(await this.isEnrolled(userId, courseId))) {
      const free = await this.findOpenFreeModule(course);
      if (!free || lesson.moduleId !== free.id) {
        throw new ForbiddenException('Enroll in this course to access lessons');
      }
    }
    if (lesson.requiresPrevious && course.teacherId !== userId) {
      const { lessonsInOrder } = await this.loadCurriculum(courseId);
      const prev = lessonsInOrder[lessonsInOrder.findIndex((l) => l.id === lesson.id) - 1];
      const done =
        !prev ||
        (await this.progress.exists({ where: { userId, lessonId: prev.id, completed: true } }));
      if (!done) {
        throw new ForbiddenException('Complete the previous lesson first');
      }
    }
    return lesson;
  }

  async getLearningBundle(userId: string, courseId: string) {
    const course = await this.findByIdOrFail(courseId);
    const enrolled = await this.isEnrolled(userId, courseId);
    const { moduleRows, lessonsInOrder } = await this.loadCurriculum(courseId);
    const freeModuleId =
      course.status === 'published' ? moduleRows.find((m) => m.isFree)?.id : undefined;
    if (!enrolled && !freeModuleId) {
      throw new ForbiddenException('Enroll in this course to access lessons');
    }
    const ids = lessonsInOrder.map((l) => l.id);
    const progressRows = ids.length
      ? await this.progress.find({
          where: { userId, lessonId: In(ids) },
        })
      : [];
    const pmap = new Map(progressRows.map((p) => [p.lessonId, p]));
    const isOwner = course.teacherId === userId;
    // Previous lesson in course order, so the first lesson of a module depends on the last of the one before.
    const isBlocked = (l: CourseLesson, i: number) => {
      const prev = lessonsInOrder[i - 1];
      return !isOwner && l.requiresPrevious && !!prev && !pmap.get(prev.id)?.completed;
    };
    const resourceRows = enrolled
      ? await this.resources.find({
          where: { courseId },
          order: { sortOrder: 'ASC' },
        })
      : [];
    return {
      courseId: course.id,
      title: course.title,
      teacherName: course.teacherName,
      enrolled,
      modules: moduleRows.map((m) => this.toModuleRow(m)),
      lessons: lessonsInOrder.map((l, i) => ({
        id: l.id,
        moduleId: l.moduleId,
        title: l.title,
        duration: l.duration,
        description: l.description ?? '',
        requiresPrevious: l.requiresPrevious,
        blocked: isBlocked(l, i),
        completed: pmap.get(l.id)?.completed ?? false,
        sortOrder: l.sortOrder,
        hasVideo: Boolean(l.videoObjectKey?.trim()),
        hasPdf: Boolean(l.pdfObjectKey?.trim()),
        hasQuiz: Boolean(l.quizData?.questions?.length),
        locked: !enrolled && l.moduleId !== freeModuleId,
      })),
      resources: resourceRows.map((r) => ({
        id: r.id,
        name: r.name,
        sizeLabel: r.sizeLabel,
        hasFile: Boolean(r.objectKey?.trim()),
      })),
    };
  }

  async getLessonPlayUrl(userId: string, courseId: string, lessonId: string) {
    const lesson = await this.findAccessibleLesson(userId, courseId, lessonId);
    const key = lesson.videoObjectKey?.trim();
    if (!key) {
      throw new NotFoundException('No video for this lesson');
    }
    try {
      const expires = 3600;
      const url = await this.minio.getPresignedGetUrl(key, expires);
      return { url, expiresIn: expires };
    } catch {
      throw new NotFoundException('Playback is not available');
    }
  }

  async getLessonPdfUrl(userId: string, courseId: string, lessonId: string) {
    const lesson = await this.findAccessibleLesson(userId, courseId, lessonId);
    const key = lesson.pdfObjectKey?.trim();
    if (!key) {
      throw new NotFoundException('No PDF for this lesson');
    }
    try {
      const expires = 3600;
      const url = await this.minio.getPresignedGetUrl(key, expires);
      return { url, expiresIn: expires };
    } catch {
      throw new NotFoundException('PDF source is not available');
    }
  }

  async markLessonComplete(
    userId: string,
    courseId: string,
    lessonId: string,
  ) {
    await this.findAccessibleLesson(userId, courseId, lessonId);
    let row = await this.progress.findOne({
      where: { userId, lessonId },
    });
    const now = new Date();
    if (!row) {
      row = this.progress.create({
        userId,
        lessonId,
        completed: true,
        completedAt: now,
      });
    } else {
      row.completed = true;
      row.completedAt = now;
    }
    await this.progress.save(row);
    return { ok: true };
  }

  async addCourseReview(
    userId: string,
    courseId: string,
    dto: CreateCourseReviewDto,
  ) {
    await this.assertEnrolled(userId, courseId);
    await this.findByIdOrFail(courseId);
    let r = await this.reviews.findOne({ where: { courseId, userId } });
    if (!r) {
      r = this.reviews.create({
        courseId,
        userId,
        rating: dto.rating,
        comment: dto.comment.trim(),
      });
    } else {
      r.rating = dto.rating;
      r.comment = dto.comment.trim();
    }
    await this.reviews.save(r);
    await this.syncCourseRating(courseId);
    const withUser = await this.reviews.findOne({
      where: { id: r.id },
      relations: { user : true },
    });
    return {
      id: r.id,
      authorName: withUser?.user?.name ?? 'Student',
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    };
  }

  private async syncCourseRating(courseId: string) {
    const raw = await this.reviews
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'avg')
      .where('r.course_id = :courseId', { courseId })
      .getRawOne<{ avg: string }>();
    const avg = raw?.avg != null ? parseFloat(raw.avg) : null;
    const c = await this.findByIdOrFail(courseId);
    if (avg != null && !Number.isNaN(avg)) {
      c.rating = Math.round(avg * 10) / 10;
    }
    await this.courses.save(c);
  }

  async createForTeacher(
    userId: string,
    teacherDisplayName: string,
    dto: CreateCourseDto,
  ) {
    if (dto.acceptTerms !== true) {
      throw new BadRequestException('You must accept the Teacher Agreement to create a course');
    }
    const gradient =
      dto.thumbnailGradient ?? 'from-slate-500 to-slate-700';
    const row = this.courses.create({
      teacherId: userId,
      teacherName: teacherDisplayName,
      teacherTermsAcceptedAt: new Date(),
      teacherTermsVersion: TERMS_VERSION,
      title: dto.title,
      category: dto.category,
      price: dto.price,
      duration: dto.duration,
      description: dto.description,
      thumbnailGradient: gradient,
      rating: 0,
      studentCount: 0,
      courseType: dto.courseType ?? 'recorded',
    });
    if (dto.previewVideoKey?.trim()) {
      row.previewVideoKey = dto.previewVideoKey.trim();
    }
    const saved = await this.courses.save(row);
    return this.findOnePublic(saved.id);
  }

  async createForAdmin(
    adminId: string,
    adminName: string,
    dto: CreateCourseDto,
  ) {
    const gradient =
      dto.thumbnailGradient ?? 'from-slate-500 to-slate-700';

    const row = this.courses.create({
      teacherId: dto.teacherId?.trim() || null, 
      teacherName: dto.teacherName?.trim() || adminName,   
      title: dto.title,
      category: dto.category,
      price: dto.price,
      duration: dto.duration,
      description: dto.description,
      thumbnailGradient: gradient,
      rating: 0,
      studentCount: 0,
      courseType: dto.courseType ?? 'recorded',
      createdBy: adminId, 
      status: dto.status ?? 'published',                     
    });

    if (dto.previewVideoKey?.trim()) {
      row.previewVideoKey = dto.previewVideoKey.trim();
    }

    const saved = await this.courses.save(row);
    return this.findOnePublic(saved.id);
  }

  /**
   * Upload preview video via API (browser → Nest → MinIO). Avoids presigned PUT to MINIO_PUBLIC_URL.
   */
  async uploadOwnedPreviewVideo(
    userId: string,
    courseId: string,
    body: Buffer,
    contentType: string,
  ) {
    await this.assertOwner(userId, courseId);
    if (!body?.length) {
      throw new BadRequestException('empty file');
    }
    const ct =
      contentType && contentType.startsWith('video/')
        ? contentType
        : 'video/mp4';
    const key = `courses/${courseId}/preview-${Date.now()}.mp4`;
    await this.minio.putObjectBuffer(key, body, ct);
    return this.updateOwned(userId, courseId, { previewVideoKey: key ?? undefined });
  }

  async createLessonForOwner(
    userId: string,
    courseId: string,
    dto: CreateLessonDto,
  ) {
    await this.assertOwner(userId, courseId);
    const targetModule = dto.moduleId
      ? await this.findModuleOrFail(courseId, dto.moduleId)
      : await this.lastModuleOrCreate(courseId);
    const row = this.lessons.create({
      courseId,
      moduleId: targetModule.id,
      title: dto.title.trim(),
      duration: dto.duration.trim(),
      description: dto.description?.trim() ?? '',
      sortOrder: dto.sortOrder,
      requiresPrevious: dto.requiresPrevious ?? false,
      videoObjectKey: null,
      pdfObjectKey: null,
    });
    const saved = await this.lessons.save(row);
    return {
      id: saved.id,
      moduleId: saved.moduleId,
      title: saved.title,
      duration: saved.duration,
      description: saved.description,
      sortOrder: saved.sortOrder,
      requiresPrevious: saved.requiresPrevious,
    };
  }

  async setLessonRequiresPreviousForOwner(
    userId: string,
    courseId: string,
    lessonId: string,
    requiresPrevious: boolean,
  ) {
    await this.assertOwner(userId, courseId);
    const res = await this.lessons.update({ id: lessonId, courseId }, { requiresPrevious });
    if (!res.affected) {
      throw new NotFoundException('Lesson not found');
    }
    return { ok: true, requiresPrevious };
  }

  private async findModuleOrFail(courseId: string, moduleId: string) {
    const m = await this.modules.findOne({ where: { id: moduleId, courseId } });
    if (!m) {
      throw new NotFoundException('Module not found');
    }
    return m;
  }

  private async lastModuleOrCreate(courseId: string) {
    const last = await this.modules.findOne({
      where: { courseId },
      order: { sortOrder: 'DESC' },
    });
    return (
      last ??
      this.modules.save(
        this.modules.create({ courseId, title: 'Course Content', sortOrder: 0 }),
      )
    );
  }

  async createModuleForOwner(userId: string, courseId: string, dto: SaveModuleDto) {
    await this.assertOwner(userId, courseId);
    const last = await this.modules.findOne({
      where: { courseId },
      order: { sortOrder: 'DESC' },
    });
    const saved = await this.modules.save(
      this.modules.create({
        courseId,
        title: dto.title.trim(),
        sortOrder: last ? last.sortOrder + 1 : 0,
      }),
    );
    return this.toModuleRow(saved);
  }

  async renameModuleForOwner(
    userId: string,
    courseId: string,
    moduleId: string,
    dto: SaveModuleDto,
  ) {
    await this.assertOwner(userId, courseId);
    const m = await this.findModuleOrFail(courseId, moduleId);
    m.title = dto.title.trim();
    await this.modules.save(m);
    return this.toModuleRow(m);
  }

  /** Turns a module into the course's free intro module (or back); only one per course. */
  async setModuleFreeForOwner(
    userId: string,
    courseId: string,
    moduleId: string,
    isFree: boolean,
  ) {
    await this.assertOwner(userId, courseId);
    const m = await this.findModuleOrFail(courseId, moduleId);
    if (isFree) {
      await this.modules.update({ courseId, isFree: true }, { isFree: false });
    }
    m.isFree = isFree;
    await this.modules.save(m);
    return this.toModuleRow(m);
  }

  /** Deletes the module together with its lessons (the UI confirms first). */
  async removeModuleFromOwner(userId: string, courseId: string, moduleId: string) {
    await this.assertOwner(userId, courseId);
    const m = await this.findModuleOrFail(courseId, moduleId);
    const moduleLessons = await this.lessons.find({ where: { courseId, moduleId } });
    const lessonIds = moduleLessons.map((l) => l.id);
    await this.lessons.remove(moduleLessons);
    await this.modules.remove(m);
    for (const id of lessonIds) {
      await this.minio.deletePrefix(`courses/${courseId}/lessons/${id}/`);
    }
    return { ok: true };
  }

  async reorderModules(userId: string, courseId: string, moduleIds: string[]) {
    await this.assertOwner(userId, courseId);
    await Promise.all(
      moduleIds.map((id, index) =>
        this.modules.update({ id, courseId }, { sortOrder: index }),
      ),
    );
    return { ok: true };
  }

  async uploadOwnedLessonVideo(
    userId: string,
    courseId: string,
    lessonId: string,
    body: Buffer,
    contentType: string,
  ) {
    await this.assertOwner(userId, courseId);
    if (!body?.length) {
      throw new BadRequestException('empty file');
    }
    const lesson = await this.lessons.findOne({
      where: { id: lessonId, courseId },
    });
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    const ct =
      contentType && contentType.startsWith('video/')
        ? contentType
        : 'video/mp4';
    const key = `courses/${courseId}/lessons/${lessonId}/video-${Date.now()}.mp4`;
    await this.minio.putObjectBuffer(key, body, ct);
    const oldKey = lesson.videoObjectKey;
    lesson.videoObjectKey = key;
    await this.lessons.save(lesson);
    await this.deleteCourseFile(courseId, oldKey);
    return { ok: true, videoObjectKey: key };
  }

  async uploadOwnedLessonPdf(
    userId: string,
    courseId: string,
    lessonId: string,
    body: Buffer,
    contentType: string,
  ) {
    await this.assertOwner(userId, courseId);
    if (!body?.length) {
      throw new BadRequestException('empty file');
    }
    const lesson = await this.lessons.findOne({
      where: { id: lessonId, courseId },
    });
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    const ct = 'application/pdf';
    const key = `courses/${courseId}/lessons/${lessonId}/doc-${Date.now()}.pdf`;
    await this.minio.putObjectBuffer(key, body, ct);
    const oldKey = lesson.pdfObjectKey;
    lesson.pdfObjectKey = key;
    await this.lessons.save(lesson);
    await this.deleteCourseFile(courseId, oldKey);
    return { ok: true, pdfObjectKey: key };
  }

  async uploadOwnedThumbnailImage(
    userId: string,
    courseId: string,
    body: Buffer,
    contentType: string,
  ) {
    await this.assertOwner(userId, courseId);
    if (!body?.length) {
      throw new BadRequestException('empty file');
    }
    const ct = contentType || '';
    if (!ct.startsWith('image/')) {
      throw new BadRequestException('file must be an image (PNG, JPEG, WebP)');
    }
    const maxBytes = 2 * 1024 * 1024;
    if (body.length > maxBytes) {
      throw new BadRequestException('image must be 2MB or smaller');
    }
    const ext =
      ct === 'image/png'
        ? 'png'
        : ct === 'image/webp'
          ? 'webp'
          : ct === 'image/gif'
            ? 'gif'
            : 'jpg';
    const key = `courses/${courseId}/thumbnail-${Date.now()}.${ext}`;
    await this.minio.putObjectBuffer(key, body, ct);
    const row = await this.assertOwner(userId, courseId);
    const oldKey = row.thumbnailImageKey;
    row.thumbnailImageKey = key;
    await this.courses.save(row);
    await this.deleteCourseFile(courseId, oldKey);
    return { ok: true, thumbnailImageKey: key };
  }

  async uploadOwnedResourceFile(
    userId: string,
    courseId: string,
    body: Buffer,
    contentType: string,
    originalName: string,
  ) {
    await this.assertOwner(userId, courseId);
    if (!body?.length) {
      throw new BadRequestException('empty file');
    }
    const maxBytes = 50 * 1024 * 1024;
    if (body.length > maxBytes) {
      throw new BadRequestException('resource must be 50MB or smaller');
    }
    const safe = (originalName || 'file')
      .replace(/[^\w.\-()+ ]/g, '_')
      .slice(0, 180);
    const key = `courses/${courseId}/resources/${Date.now()}-${safe}`;
    const ct =
      contentType && contentType.length > 0
        ? contentType
        : 'application/octet-stream';
    await this.minio.putObjectBuffer(key, body, ct);
    const sortOrder = await this.resources.count({ where: { courseId } });
    const name =
      originalName.trim().slice(0, 200) || safe || 'Resource';
    const row = this.resources.create({
      courseId,
      name,
      sizeLabel: this.formatBytes(body.length),
      objectKey: key,
      sortOrder,
    });
    await this.resources.save(row);
    return {
      id: row.id,
      name: row.name,
      sizeLabel: row.sizeLabel,
    };
  }

  private formatBytes(n: number): string {
    if (n < 1024) {
      return `${n} B`;
    }
    if (n < 1024 * 1024) {
      return `${(n / 1024).toFixed(1)} KB`;
    }
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  }

  private async assertOwner(userId: string, courseId: string) {
    const c = await this.findByIdOrFail(courseId);
    if (c.teacherId !== userId) {
      throw new ForbiddenException('You do not manage this course');
    }
    return c;
  }

  async updateOwned(userId: string, courseId: string, dto: UpdateCourseDto) {
    const c = await this.assertOwner(userId, courseId);
    if (dto.price !== undefined && dto.price !== c.price) {
      // Conditional update so two quick requests can't both get through the 24h limit.
      const res = await this.courses
        .createQueryBuilder()
        .update(Course)
        .set({ price: dto.price, priceChangedAt: () => 'now()' })
        .where('id = :id', { id: courseId })
        .andWhere(`(price_changed_at IS NULL OR price_changed_at <= now() - interval '24 hours')`)
        .execute();
      if (!res.affected) {
        const next = new Date((c.priceChangedAt?.getTime() ?? Date.now()) + PRICE_CHANGE_COOLDOWN_MS);
        throw new HttpException(
          `The price can only be changed once every 24 hours. Next change allowed after ${next.toISOString()}.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      const fresh = await this.findByIdOrFail(courseId);
      c.price = fresh.price;
      c.priceChangedAt = fresh.priceChangedAt;
    }
    if (dto.title !== undefined) c.title = dto.title;
    if (dto.category !== undefined) c.category = dto.category;
    if (dto.duration !== undefined) c.duration = dto.duration;
    if (dto.description !== undefined) c.description = dto.description;
    if (dto.thumbnailGradient !== undefined) {
      c.thumbnailGradient = dto.thumbnailGradient;
    }
    // Preview/thumbnail keys must be files of this course; anything else could expose another
    // course's paid content as a public preview.
    const replaced: (string | null)[] = [];
    if (dto.previewVideoKey !== undefined) {
      const next = this.ownCourseKey(courseId, dto.previewVideoKey);
      if (c.previewVideoKey !== next) replaced.push(c.previewVideoKey);
      c.previewVideoKey = next;
    }

    if (dto.thumbnailImageKey !== undefined) {
      const next = this.ownCourseKey(courseId, dto.thumbnailImageKey);
      if (c.thumbnailImageKey !== next) replaced.push(c.thumbnailImageKey);
      c.thumbnailImageKey = next;
    }
    if (dto.status !== undefined) c.status = dto.status;
    await this.courses.save(c);
    await Promise.all(replaced.map((k) => this.deleteCourseFile(courseId, k)));
    return this.findOnePublic(courseId);
  }

  async removeOwned(userId: string, courseId: string) {
    await this.assertOwner(userId, courseId);
    await this.courses.delete({ id: courseId });
    await this.minio.deletePrefix(`courses/${courseId}/`);
    return { ok: true };
  }

  async removeAdmin(courseId: string) {
    const course = await this.courses.findOne({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    await this.courses.remove(course);
    await this.minio.deletePrefix(`courses/${courseId}/`);
    return { ok: true };
  }

  async removeLessonFromOwner(
    userId: string,
    courseId: string,
    lessonId: string,
  ) {
    await this.assertOwner(userId, courseId);
    const lesson = await this.lessons.findOne({
      where: { id: lessonId, courseId },
    });
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    await this.lessons.remove(lesson);
    await this.minio.deletePrefix(`courses/${courseId}/lessons/${lessonId}/`);
    return { ok: true };
  }

  /** Normalises a storage key set on a course: null when empty, and only files of that course. */
  private ownCourseKey(courseId: string, key: string | null | undefined): string | null {
    const k = key?.trim() || null;
    if (k && !k.startsWith(`courses/${courseId}/`)) {
      throw new BadRequestException('File does not belong to this course');
    }
    return k;
  }

  /** Deletes a replaced file, but only if it lives in this course's folder. Never throws. */
  private async deleteCourseFile(courseId: string, key: string | null | undefined) {
    if (key && key.startsWith(`courses/${courseId}/`)) {
      await this.minio.deleteObject(key);
    }
  }

  async listTeacherListings(userId: string) {
    const rows = await this.courses.find({
      where: { teacherId: userId },
      order: { title: 'ASC' },
    });
    return rows.map((c) => ({ ...this.toResponse(c), ...this.ownerFields(c) }));
  }

  /** Owner-only numbers for the course management page (GET /courses/:id is public). */
  async getOwnerStats(userId: string, courseId: string) {
    const c = await this.assertOwner(userId, courseId);
    return this.ownerFields(c);
  }

  private ownerFields(c: Course) {
    return {
      totalEarnings: c.totalEarnings,
      teacherEarnings: c.teacherEarnings,
      priceChangedAt: c.priceChangedAt,
      nextPriceChangeAt: c.priceChangedAt
        ? new Date(c.priceChangedAt.getTime() + PRICE_CHANGE_COOLDOWN_MS)
        : null,
    };
  }

  async getTeacherStudents(teacherId: string) {
    // Get all teacher's courses
    const teacherCourses = await this.courses.find({
      where: { teacherId },
    });

    if (!teacherCourses.length) return [];

    const courseMap = new Map(teacherCourses.map((c) => [c.id, c.title]));
    const courseIds = teacherCourses.map((c) => c.id);

    // Get all enrollments for those courses
    const enrollments = await this.enrollments.find({
      where: { courseId: In(courseIds) },
      relations: { user: true },
    });

    // Get lesson progress for each student
    return Promise.all(
      enrollments.map(async (e) => {
        const courseLessons = await this.lessons.find({
          where: { courseId: e.courseId },
        });
        const completedLessons = await this.progress.count({
          where: {
            userId: e.userId,
            completed: true,
            lessonId: In(courseLessons.map((l) => l.id)),
          },
        });
        const totalLessons = courseLessons.length;
        const progressPct = totalLessons
          ? Math.round((completedLessons / totalLessons) * 100)
          : 0;

        return {
          id: e.userId,
          name: e.user?.name ?? 'Student',
          course: courseMap.get(e.courseId) ?? 'Unknown',
          courseId: e.courseId,
          progress: progressPct,
          status: progressPct === 100
            ? 'completed'
            : progressPct > 0
              ? 'active'
              : 'inactive',
          joined: e.enrolledAt.toLocaleDateString(),
          lastActive: 'N/A',
        };
      }),
    );
  }

  async getResourceDownloadUrl(
    userId: string,
    courseId: string,
    resourceId: string,
  ) {
    // Check enrolled
    await this.assertEnrolled(userId, courseId);

    // Find resource
    const resource = await this.resources.findOne({
      where: { id: resourceId, courseId },
    });
    if (!resource) throw new NotFoundException('Resource not found');

    const key = resource.objectKey?.trim();
    if (!key) throw new NotFoundException('No file attached to this resource');

    // Generate presigned download URL
    const url = await this.minio.getPresignedGetUrl(key, 3600);
    return { url, name: resource.name };
  }

  async saveLessonQuiz(userId: string, courseId: string, lessonId: string, dto: SaveQuizDto) {
    await this.assertOwner(userId, courseId);
    const lesson = await this.lessons.findOne({ where: { id: lessonId, courseId } });
    if (!lesson) throw new NotFoundException('Lesson not found');

    lesson.quizData = { questions: dto.questions };
    await this.lessons.save(lesson);
    return { ok: true };
  }

  async getLessonQuiz(userId: string, courseId: string, lessonId: string) {
    const lesson = await this.findAccessibleLesson(userId, courseId, lessonId);
    if (!lesson.quizData) throw new NotFoundException('No quiz for this lesson');

    return lesson.quizData;
  }

  async reorderLessons(
    userId: string,
    courseId: string,
    lessonIds: string[],
    moduleId?: string,
  ) {
    await this.assertOwner(userId, courseId);
    if (moduleId) {
      await this.findModuleOrFail(courseId, moduleId);
    }

    const updatePromises = lessonIds.map((lessonId, index) =>
      this.lessons.update(
        { id: lessonId, courseId },
        moduleId ? { sortOrder: index, moduleId } : { sortOrder: index },
      )
    );

    await Promise.all(updatePromises);
    return { ok: true };
  }
}
