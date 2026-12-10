import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Score } from '../scores/score.entity.js';

export type LeaderboardPeriod = 'all' | 'weekly';

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  bestScore: number;
  games: number;
}

@Injectable()
export class LeaderboardService {
  constructor(
    @InjectRepository(Score)
    private readonly scores: Repository<Score>,
  ) {}

  /**
   * Top players by their best single-quiz score. Practice runs are excluded.
   * The weekly board only counts scores from the last 7 days.
   */
  async top(
    period: LeaderboardPeriod,
    limit = 50,
  ): Promise<LeaderboardEntry[]> {
    const qb = this.scores
      .createQueryBuilder('s')
      .innerJoin('s.user', 'u')
      .select('u.id', 'userId')
      .addSelect('u.displayName', 'displayName')
      .addSelect('MAX(s.score)', 'bestScore')
      .addSelect('COUNT(s.id)', 'games')
      .where('s.mode != :practice', { practice: 'practice' })
      .groupBy('u.id')
      .addGroupBy('u.displayName')
      .orderBy('"bestScore"', 'DESC')
      .limit(limit);

    if (period === 'weekly') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      qb.andWhere('s.created_at >= :weekAgo', { weekAgo });
    }

    const rows = await qb.getRawMany<{
      userId: string;
      displayName: string;
      bestScore: string;
      games: string;
    }>();

    return rows.map((r, i) => ({
      rank: i + 1,
      userId: r.userId,
      displayName: r.displayName,
      bestScore: Number(r.bestScore),
      games: Number(r.games),
    }));
  }
}
