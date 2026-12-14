import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/**
 * A community-published question pack. Each pack stores its questions as an
 * embedded JSON column to avoid a separate join table for reads.
 */
@Entity('community_packs')
@Index(['createdAt'])
@Index(['downloadCount'])
export class CommunityPack {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  /** Author user id — optional (may be null for pre-seeded packs). */
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL', eager: false })
  author!: User | null;

  /** Display name snapshot so it shows even if the user is deleted. */
  @Column({ name: 'author_display_name', nullable: true, type: 'varchar' })
  authorDisplayName!: string | null;

  /**
   * JSON-serialised array of PackQuestion objects:
   * { id, type, difficulty, question, correctAnswer, incorrectAnswers }[]
   */
  @Column({ name: 'questions_json', type: 'text' })
  questionsJson!: string;

  @Column({ name: 'question_count', type: 'int', default: 0 })
  questionCount!: number;

  /** Comma-separated tags (e.g. "science,history") for lightweight filtering. */
  @Column({ type: 'text', default: '' })
  tags!: string;

  @Column({ name: 'download_count', type: 'int', default: 0 })
  downloadCount!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
