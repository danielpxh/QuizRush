import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthUser } from '../auth/jwt.strategy.js';
import { CreateCommunityPackDto } from './dto/create-community-pack.dto.js';
import { CommunityPacksService } from './community-packs.service.js';

@Controller('community-packs')
export class CommunityPacksController {
  constructor(private readonly svc: CommunityPacksService) {}

  /**
   * GET /community-packs
   * Public. Query params: search, tags, sort (newest|popular), limit, offset.
   */
  @Get()
  list(
    @Query('search') search?: string,
    @Query('tags') tags?: string,
    @Query('sort') sort?: 'newest' | 'popular',
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.svc.findAll({
      search,
      tags,
      sort,
      limit: limit ? parseInt(limit, 10) : 20,
      offset: offset ? parseInt(offset, 10) : 0,
    });
  }

  /**
   * GET /community-packs/:id
   * Public. Returns full pack including questions.
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  /**
   * POST /community-packs
   * Auth required. Publishes a new community pack.
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateCommunityPackDto,
  ) {
    return this.svc.create(dto, user.id, user.displayName);
  }

  /**
   * POST /community-packs/:id/download
   * Public. Increments download count and returns the full pack.
   */
  @Post(':id/download')
  download(@Param('id') id: string) {
    return this.svc.download(id);
  }

  /**
   * DELETE /community-packs/:id
   * Auth required. Only the pack's author can delete it.
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.svc.remove(id, user.id);
  }
}
