import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/** A single finished-quiz result submitted by a user. */
@Entity('scores')
@Index(['createdAt'])
export class Score {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => User, (user) => user.scores, { onDelete: 'CASCADE' })
  user!: User;

  @Column({ type: 'int' })
  score!: number;

  @Column({ name: 'correct_count', type: 'int' })
  correctCount!: number;

  @Column({ type: 'int' })
  total!: number;

  @Column({ name: 'best_streak', type: 'int', default: 0 })
  bestStreak!: number;

  @Column({ name: 'total_time_ms', type: 'int', default: 0 })
  totalTimeMs!: number;

  @Column({ name: 'category_name', default: 'Any Category' })
  categoryName!: string;

  @Column({ default: 'any' })
  difficulty!: string;

  @Column({ default: 'standard' })
  mode!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
