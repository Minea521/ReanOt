import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Course } from './course.entity';

/** A section of a course ("Module 1: ...") that groups lessons. */
@Entity('course_modules')
@Index(['courseId', 'sortOrder'])
export class CourseModule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'course_id', type: 'uuid' })
  courseId: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column()
  title: string;

  /**
   * Free intro module ("Module 0"): any logged-in user can open its lessons without enrolling.
   * At most one per course; always listed first.
   */
  @Column({ name: 'is_free', type: 'boolean', default: false })
  isFree: boolean;

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;
}
