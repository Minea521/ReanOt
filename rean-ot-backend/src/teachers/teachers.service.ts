import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Teacher } from '../entities/teacher.entity';
import { Course } from '../entities/course/course.entity';
import { UpdateTeacherProfileDto } from './dto/update-teacher-profile.dto';
import { MinioInfraService } from '../infra/minio-infra.service';

/** Per-teacher numbers derived from their published courses. */
type CourseStats = {
  courseCount: number;
  studentCount: number;
  /** Average of the ratings of courses that have at least one review; 0 when none do. */
  rating: number;
  ratedCourseCount: number;
};

const EMPTY_STATS: CourseStats = { courseCount: 0, studentCount: 0, rating: 0, ratedCourseCount: 0 };

@Injectable()
export class TeachersService {
  constructor(
    @InjectRepository(Teacher)
    private readonly teacherRepository: Repository<Teacher>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    private readonly db: DataSource,
    private readonly minioService: MinioInfraService,
  ) {}

  /** Public teacher directory: suspended accounts are hidden; sorted by rating. */
  async findAll() {
    const teachers = await this.teacherRepository.find({
      where: { user: { isSuspended: false } },
      relations: { user: true },
    });
    const stats = await this.courseStats(teachers.map((t) => t.userId));

    const rows = await Promise.all(
      teachers.map(async (teacher) => this.toPublic(teacher, stats.get(teacher.userId) ?? EMPTY_STATS)),
    );
    return rows.sort((a, b) => b.rating - a.rating || b.studentCount - a.studentCount);
  }

  async findByUserId(userId: string): Promise<Teacher> {
    const teacher = await this.teacherRepository.findOne({
      where: { userId },
      relations: {
        user: true,
      },
    });

    if (!teacher) {
      throw new NotFoundException('Teacher profile not found');
    }

    return teacher;
  }

  async updateProfile(
    userId: string,
    dto: UpdateTeacherProfileDto,
  ): Promise<Teacher> {
    const teacher = await this.findByUserId(userId);

    if (dto.bio !== undefined) teacher.bio = dto.bio;
    if (dto.phone !== undefined) teacher.phone = dto.phone;
    if (dto.subjects !== undefined) teacher.subjects = dto.subjects;

    return this.teacherRepository.save(teacher);
  }

  /** Public profile with the teacher's published courses. Suspended accounts are treated as not found. */
  async findOne(id: string) {
    const teacher = await this.teacherRepository.findOne({
      where: { id, user: { isSuspended: false } },
      relations: {
        user: true,
      },
    });

    if (!teacher) {
      throw new NotFoundException('Teacher profile not found');
    }

    const [stats, courses] = await Promise.all([
      this.courseStats([teacher.userId]),
      this.courseRepository.find({
        where: { teacherId: teacher.userId, status: 'published' },
        order: { studentCount: 'DESC', title: 'ASC' },
      }),
    ]);

    return {
      ...(await this.toPublic(teacher, stats.get(teacher.userId) ?? EMPTY_STATS)),
      courses: courses.map((c) => ({
        id: c.id,
        title: c.title,
        teacher: c.teacherName,
        price: c.price,
        rating: c.rating,
        thumbnailGradient: c.thumbnailGradient,
        duration: c.duration,
        studentCount: c.studentCount,
        category: c.category,
        courseType: c.courseType,
        hasThumbnailImage: Boolean(c.thumbnailImageKey?.trim()),
      })),
    };
  }

  /** Public fields only: no phone number or other contact details. */
  private async toPublic(teacher: Teacher, stats: CourseStats) {
    const avatarUrl = await this.minioService.getAvatarUrl(teacher.user?.avatar);

    return {
      id: teacher.id,
      bio: teacher.bio,
      subjects: teacher.subjects || [],
      name: teacher.user?.name || 'Instructor',
      avatarUrl,
      avatarColor: teacher.user?.avatarColor || 'bg-blue-600',
      ...stats,
    };
  }

  /** One query for all given teachers (keyed by user id); courses count only when published. */
  private async courseStats(userIds: string[]) {
    const map = new Map<string, CourseStats>();
    if (!userIds.length) return map;

    const rows: { teacher_id: string; course_count: number; student_count: number; rating: string | null; rated_course_count: number }[] =
      await this.db.query(
        `SELECT c.teacher_id,
                COUNT(*)::int AS course_count,
                COALESCE(SUM(c.student_count), 0)::int AS student_count,
                AVG(c.rating) FILTER (WHERE r.course_id IS NOT NULL) AS rating,
                COUNT(r.course_id)::int AS rated_course_count
           FROM courses c
           LEFT JOIN (SELECT DISTINCT course_id FROM course_reviews) r ON r.course_id = c.id
          WHERE c.status = 'published' AND c.teacher_id = ANY($1)
          GROUP BY c.teacher_id`,
        [userIds],
      );
    for (const r of rows) {
      map.set(r.teacher_id, {
        courseCount: r.course_count,
        studentCount: r.student_count,
        rating: r.rating === null ? 0 : Math.round(Number(r.rating) * 10) / 10,
        ratedCourseCount: r.rated_course_count,
      });
    }
    return map;
  }
}
