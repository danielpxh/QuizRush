import {
  Controller,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { QuestionPoolService } from './question-pool.service.js';

/**
 * GET /api/questions
 *
 * Questions are served from a server-side in-memory pool that is refilled
 * every 10 minutes by a cron job. The DB is queried on a schedule, not on
 * every user request, so concurrent users never trigger duplicate DB hits.
 *
 * Query params:
 *   amount     – 1–50 (default 20)
 *   categoryId – OpenTDB category id; 0 = any (default 0)
 *   difficulty – 'easy' | 'medium' | 'hard' | 'any' (default 'any')
 *   type       – 'multiple' | 'boolean' | 'any' (default 'any')
 *
 * Attribution: questions sourced from Open Trivia DB (https://opentdb.com)
 * under CC BY-SA 4.0.
 */
@Controller('questions')
export class QuestionsController {
  constructor(private readonly pool: QuestionPoolService) {}

  @Get()
  find(
    @Query('amount', new DefaultValuePipe(20), ParseIntPipe) rawAmount: number,
    @Query('categoryId', new DefaultValuePipe(0), ParseIntPipe) categoryId: number,
    @Query('difficulty', new DefaultValuePipe('any')) difficulty: string,
    @Query('type', new DefaultValuePipe('any')) type: string,
  ) {
    const amount = Math.min(Math.max(rawAmount, 1), 50);
    const safeCategory = Number.isFinite(categoryId) ? categoryId : 0;
    const safeDifficulty = ['easy', 'medium', 'hard', 'any'].includes(difficulty)
      ? difficulty
      : 'any';
    const safeType = ['multiple', 'boolean', 'any'].includes(type) ? type : 'any';

    return this.pool.serve(amount, safeCategory, safeDifficulty, safeType);
  }
}
