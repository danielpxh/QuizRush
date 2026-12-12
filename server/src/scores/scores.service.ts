import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Score } from './score.entity.js';
import { SharedResult } from './shared-result.entity.js';
import type { CreateScoreDto } from './dto/create-score.dto.js';
import type { CreateSharedResultDto } from './dto/create-shared-result.dto.js';

@Injectable()
export class ScoresService {
  constructor(
    @InjectRepository(Score)
    private readonly scores: Repository<Score>,
    @InjectRepository(SharedResult)
    private readonly shared: Repository<SharedResult>,
  ) {}

  async create(userId: string, dto: CreateScoreDto): Promise<Score> {
    // Basic integrity check: correct answers can't exceed the total.
    if (dto.correctCount > dto.total) {
      throw new BadRequestException('correctCount cannot exceed total');
    }
    const score = this.scores.create({
      user: { id: userId },
      score: dto.score,
      correctCount: dto.correctCount,
      total: dto.total,
      bestStreak: dto.bestStreak ?? 0,
      totalTimeMs: dto.totalTimeMs ?? 0,
      categoryName: dto.categoryName ?? 'Any Category',
      difficulty: dto.difficulty ?? 'any',
      mode: dto.mode ?? 'standard',
    });
    return this.scores.save(score);
  }

  findForUser(userId: string, limit = 50): Promise<Score[]> {
    return this.scores.find({
      where: { user: { id: userId } },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  /** Save a public shareable snapshot. Returns the new UUID. */
  async createShared(dto: CreateSharedResultDto): Promise<{ id: string }> {
    const row = this.shared.create({
      score: dto.score,
      correctCount: dto.correctCount,
      total: dto.total,
      bestStreak: dto.bestStreak ?? 0,
      totalTimeMs: dto.totalTimeMs ?? 0,
      categoryName: dto.categoryName ?? 'General Knowledge',
      difficulty: dto.difficulty ?? 'any',
      mode: dto.mode ?? 'standard',
      displayName: dto.displayName ?? null,
    });
    const saved = await this.shared.save(row);
    return { id: saved.id };
  }

  /** Fetch a shared result by UUID (public, no auth). */
  async getShared(id: string): Promise<SharedResult> {
    const row = await this.shared.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Result not found');
    return row;
  }
}
