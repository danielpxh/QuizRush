import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * A trivia question sourced from Open Trivia DB (CC BY-SA 4.0).
 * Questions are pre-seeded so the app never calls OpenTDB at runtime.
 * Attribution: https://opentdb.com
 */
@Entity('questions')
// Covers the primary query pattern: filter by category + difficulty + type,
// then random-order page.
@Index(['categoryId', 'difficulty', 'type'])
// Also supports fetching any-category slices by difficulty.
@Index(['difficulty', 'type'])
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** OpenTDB category numeric id (0 = "Any Category" / no filter stored). */
  @Column({ name: 'category_id', type: 'int' })
  categoryId!: number;

  @Column({ name: 'category_name' })
  categoryName!: string;

  /** 'multiple' | 'boolean' */
  @Column()
  type!: string;

  /** 'easy' | 'medium' | 'hard' */
  @Column()
  difficulty!: string;

  /** HTML-decoded question text. */
  @Column({ type: 'text' })
  question!: string;

  @Column({ name: 'correct_answer' })
  correctAnswer!: string;

  /**
   * JSON array of wrong answers (1 for boolean, 3 for multiple).
   * Stored as text to avoid needing a child table.
   */
  @Column({ name: 'incorrect_answers', type: 'text' })
  incorrectAnswers!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
