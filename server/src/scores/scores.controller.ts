import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthUser } from '../auth/jwt.strategy.js';
import { CreateScoreDto } from './dto/create-score.dto.js';
import { CreateSharedResultDto } from './dto/create-shared-result.dto.js';
import { ScoresService } from './scores.service.js';

@Controller('scores')
export class ScoresController {
  constructor(private readonly scores: ScoresService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateScoreDto) {
    return this.scores.create(user.id, dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  mine(@CurrentUser() user: AuthUser) {
    return this.scores.findForUser(user.id);
  }

  /**
   * POST /scores/share  — save a public snapshot, returns { id: uuid }
   * Optional auth: if the user is signed in their display name is included.
   * No guard so guests can also share.
   */
  @Post('share')
  createShared(@Body() dto: CreateSharedResultDto) {
    return this.scores.createShared(dto);
  }

  /**
   * GET /scores/share/:id  — fetch a snapshot by UUID (public, no auth).
   * Used by the Vercel OG edge function and the in-app share route.
   */
  @Get('share/:id')
  getShared(@Param('id') id: string) {
    return this.scores.getShared(id);
  }
}
