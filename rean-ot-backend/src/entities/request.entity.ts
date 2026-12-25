import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('requests')
export class Request {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  subject: string;

  @Column()
  title: string;

  @Column('text')
  description: string;

  @Column({ nullable: true })
  budget: string;

  @Column({ nullable: true })
  schedule: string;

  @Column({
    type: 'enum',
    enum: ['online', 'in-person', 'both'],
    default: 'online',
  })
  location: string;

  @Column({
    default: 'open',
  })
  status: string;

  @ManyToOne(() => User)
  student: User;

  @CreateDateColumn()
  createdAt: Date;
}
