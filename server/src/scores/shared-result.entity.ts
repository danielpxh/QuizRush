import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * A publicly readable snapshot of a finished quiz, created when the user
 * taps "Share". The id is a UUID used as a short, opaque share token.
 * No user PII is stored here — display name is optional and user-controlled.
 */
@Entity('shared_results')
export class SharedResult {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  score!: number;

  @Column({ name: 'correct_count' })
  correctCount!: number;

  @Column()
  total!: number;

  @Column({ name: 'best_streak', default: 0 })
  bestStreak!: number;

  @Column({ name: 'total_time_ms', default: 0 })
  totalTimeMs!: number;

  @Column({ name: 'category_name', default: 'General Knowledge' })
  categoryName!: string;

  @Column({ default: 'any' })
  difficulty!: string;

  @Column({ default: 'standard' })
  mode!: string;

  /** Optional — only set when user is signed in. */
  @Column({ name: 'display_name', type: 'varchar', nullable: true, default: null })
  displayName!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
