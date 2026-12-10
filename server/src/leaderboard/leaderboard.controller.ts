import { Controller, DefaultValuePipe, Get, Query } from '@nestjs/common';
import {
  LeaderboardService,
  type LeaderboardPeriod,
} from './leaderboard.service.js';

@Controller('leaderboard')
export class LeaderboardController {
  constructor(private readonly leaderboard: LeaderboardService) {}

  @Get()
  top(
    @Query('period', new DefaultValuePipe('all')) period: string,
  ) {
    const normalized: LeaderboardPeriod = period === 'weekly' ? 'weekly' : 'all';
    return this.leaderboard.top(normalized);
  }
}
