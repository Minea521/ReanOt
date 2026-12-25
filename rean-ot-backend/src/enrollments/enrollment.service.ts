import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Enrollment } from '../entities/enrollment.entity';
import { Course } from '../entities/course/course.entity';
import { CourseLesson } from '../entities/course/course-lesson.entity';
import { LessonProgress } from '../entities/course/lesson-progress.entity';

@Injectable()
export class EnrollmentsService {
  constructor(
    @InjectRepository(Enrollment)
    private readonly enrollments: Repository<Enrollment>,
    @InjectRepository(Course)
    private readonly courses: Repository<Course>,
    @InjectRepository(CourseLesson)
    private readonly lessons: Repository<CourseLesson>,
    @InjectRepository(LessonProgress)
    private readonly progress: Repository<LessonProgress>,
  ) {}

  async enroll(userId: string, courseId: string) {
    const course = await this.courses.findOne({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    // Paid courses are only enrolled through a confirmed payment (see PaymentsService).
    if (course.price > 0) {
      throw new ForbiddenException('This course requires payment');
    }

    const existing = await this.enrollments.findOne({
      where: { userId, courseId },
    });
    if (existing) throw new ConflictException('Already enrolled in this course');

    const row = this.enrollments.create({ userId, courseId });
    await this.enrollments.save(row);

    // ✅ increment student count
    course.studentCount = (course.studentCount ?? 0) + 1;
    await this.courses.save(course);

    return { ok: true, enrolledAt: row.enrolledAt };
  }

  async getStatus(userId: string, courseId: string) {
    const row = await this.enrollments.findOne({ where: { userId, courseId } });
    return { enrolled: Boolean(row), enrolledAt: row?.enrolledAt ?? null };
  }

  async listByUser(userId: string) {
    const rows = await this.enrollments.find({
      where: { userId },
      relations: { course: true },
      order: { enrolledAt: 'DESC' },
    });

    return Promise.all(
      rows.map(async (e) => {
        const course = e.course;
        const lessons = await this.lessons.find({
          where: { courseId: course.id },
        });
        const completedCount = lessons.length
          ? await this.progress.count({
              where: {
                userId,
                completed: true,
                lessonId: In(lessons.map((l) => l.id)),
              },
            })
          : 0;

        const progressPct = lessons.length
          ? Math.round((completedCount / lessons.length) * 100)
          : 0;

        return {
          id: e.id,
          enrolledAt: e.enrolledAt,
          progress: progressPct,
          course: {
            id: course.id,
            title: course.title,
            teacherName: course.teacherName,
            thumbnailGradient: course.thumbnailGradient,
            hasThumbnailImage: Boolean(course.thumbnailImageKey?.trim()),
            duration: course.duration,
            category: course.category,
          },
        };
      }),
    );
  }
}