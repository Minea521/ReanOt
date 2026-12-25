import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Course } from './course.entity';

@Entity('course_resources')
@Index(['courseId', 'sortOrder'])
export class CourseResource {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'course_id', type: 'uuid' })
  courseId: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column()
  name: string;

  @Column({ name: 'size_label', type: 'varchar', length: 32, default: '' })
  sizeLabel: string;

  @Column({ name: 'object_key', type: 'varchar', length: 512, nullable: true })
  objectKey: string | null;

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;
}
