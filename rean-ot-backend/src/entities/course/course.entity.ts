import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'teacher_id', type: 'uuid', nullable: true })
  teacherId: string | null;

  @Column()
  title: string;

  @Column({ name: 'teacher_name' })
  teacherName: string;

  @Column('float')
  price: number;

  @Column('float')
  rating: number;

  @Column({ name: 'thumbnail_gradient' })
  thumbnailGradient: string;

  @Column()
  duration: string;

  @Column({ name: 'student_count', type: 'int', default: 0 })
  studentCount: number;

  /** Running total of confirmed payments in USD. Added to when a payment settles; never recomputed. */
  @Column({
    name: 'total_earnings',
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: { to: (v: number) => v, from: (v: string) => Number(v) },
  })
  totalEarnings: number;

  /** Running total of the teacher's share of confirmed payments (TEACHER_SHARE_RATE of each sale). */
  @Column({
    name: 'teacher_earnings',
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: { to: (v: number) => v, from: (v: string) => Number(v) },
  })
  teacherEarnings: number;

  /** When the teacher accepted the Teacher Agreement for this course, and which version. */
  @Column({ name: 'teacher_terms_accepted_at', type: 'timestamptz', nullable: true })
  teacherTermsAcceptedAt: Date | null;

  @Column({ name: 'teacher_terms_version', type: 'varchar', length: 20, nullable: true })
  teacherTermsVersion: string | null;

  /** Last time the teacher changed the price (limited to once per 24 hours). */
  @Column({ name: 'price_changed_at', type: 'timestamptz', nullable: true })
  priceChangedAt: Date | null;

  @Column()
  category: string;

  @Column('text', { default: '' })
  description: string;

  @Column({ name: 'course_type', type: 'varchar', default: 'recorded' })
  courseType: string; // 'recorded' | 'live'

  @Column({ name: 'preview_video_key', type: 'varchar', nullable: true })
  previewVideoKey: string | null;

  @Column({ name: 'thumbnail_image_key', type: 'varchar', nullable: true })
  thumbnailImageKey: string | null;

  @Column({ nullable: true })
  createdBy: string;

  @Column({ name: 'status', type: 'varchar', default: 'published'})
  status: string; // 'published' | 'draft' | 'archived'
}
