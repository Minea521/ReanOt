import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Course } from './course.entity';
import { CourseModule } from './course-module.entity';

@Entity('course_lessons')
@Index(['courseId', 'sortOrder'])
export class CourseLesson {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'course_id', type: 'uuid' })
  courseId: string;

  /** Nullable so TYPEORM_SYNC can add the column to existing rows; backfilled on startup. */
  @Column({ name: 'module_id', type: 'uuid', nullable: true })
  moduleId: string | null;

  /** Order within the lesson's module. */
  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column()
  title: string;

  @Column({ type: 'varchar', length: 16, default: '' })
  duration: string;

  @Column('text', { default: '' })
  description: string;

  /** Learner must complete the lesson right before this one (in course order, across modules) first. */
  @Column({ name: 'requires_previous', default: false })
  requiresPrevious: boolean;

  /** Full lesson video in MinIO (enrolled learners only). */
  @Column({ name: 'video_object_key', type: 'varchar', length: 512, nullable: true })
  videoObjectKey: string | null;

  /** Lesson specific PDF document in MinIO. */
  @Column({ name: 'pdf_object_key', type: 'varchar', length: 512, nullable: true })
  pdfObjectKey: string | null;

  /** Pre-loaded multiple choice quiz data (JSONB) */
  @Column({ name: 'quiz_data', type: 'jsonb', nullable: true })
  quizData: {
    questions: Array<{
      id: string;
      question: string;
      type: 'single' | 'multiple';
      options: Array<{
        id: string;
        text: string;
        isCorrect: boolean;
      }>;
      explanation?: string;
    }>;
  } | null;

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  // SET NULL so a module row can never take lessons down with it at the DB level.
  @ManyToOne(() => CourseModule, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'module_id' })
  module: CourseModule | null;
}