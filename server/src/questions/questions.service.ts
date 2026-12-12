import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question } from './question.entity.js';

export interface QuestionRow {
  id: string;
  categoryId: number;
  categoryName: string;
  type: string;
  difficulty: string;
  question: string;
  correctAnswer: string;
  incorrectAnswers: string[];
}

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly repo: Repository<Question>,
  ) {}

  /**
   * Return up to `amount` random questions matching the filters.
   * - categoryId 0 means any category.
   * - difficulty 'any' means any difficulty.
   * - type 'any' means both multiple and boolean.
   */
  async find(
    amount: number,
    categoryId: number,
    difficulty: string,
    type: string,
  ): Promise<QuestionRow[]> {
    const qb = this.repo.createQueryBuilder('q');

    if (categoryId > 0) {
      qb.andWhere('q.categoryId = :categoryId', { categoryId });
    }
    if (difficulty !== 'any') {
      qb.andWhere('q.difficulty = :difficulty', { difficulty });
    }
    if (type !== 'any') {
      qb.andWhere('q.type = :type', { type });
    }

    // Random ordering via RANDOM() — acceptable for small tables (< 100k rows).
    const rows = await qb
      .orderBy('RANDOM()')
      .limit(amount)
      .getMany();

    return rows.map((r) => ({
      id: r.id,
      categoryId: r.categoryId,
      categoryName: r.categoryName,
      type: r.type,
      difficulty: r.difficulty,
      question: r.question,
      correctAnswer: r.correctAnswer,
      incorrectAnswers: JSON.parse(r.incorrectAnswers) as string[],
    }));
  }

  /** Total number of questions in the DB (used by the seed script). */
  count(): Promise<number> {
    return this.repo.count();
  }
}
