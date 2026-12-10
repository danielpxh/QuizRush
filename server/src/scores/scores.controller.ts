import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthUser } from '../auth/jwt.strategy.js';
import { CreateScoreDto } from './dto/create-score.dto.js';
import { ScoresService } from './scores.service.js';

@Controller('scores')
@UseGuards(JwtAuthGuard)
export class ScoresController {
  constructor(private readonly scores: ScoresService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateScoreDto) {
    return this.scores.create(user.id, dto);
  }

  @Get('me')
  mine(@CurrentUser() user: AuthUser) {
    return this.scores.findForUser(user.id);
  }
}
