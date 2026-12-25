import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('teachers')
export class Teacher {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', unique: true })
  userId: string;

  @OneToOne(() => User, (u) => u.teacherProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column('text')
  bio: string;

  @Column({ type: 'varchar', nullable: true })
  phone: string;

  @Column({ type: 'jsonb', nullable: true })
  subjects?: string[];

  // hourlyRate, completedClasses and rating are left over from 1-on-1 tutoring and are no longer used:
  // the public rating is now the average of the teacher's course ratings (TeachersService.courseStats).
  // Kept so TYPEORM_SYNC doesn't drop the columns and their data.
  @Column({ name: 'hourly_rate', type: 'float', nullable: true })
  hourlyRate?: number;

  @Column({ name: 'completed_classes', type: 'int', default: 0 })
  completedClasses: number;

  @Column({ type: 'float', default: 0 })
  rating: number;
}
