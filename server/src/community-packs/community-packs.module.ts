import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommunityPack } from './community-pack.entity.js';
import { CommunityPacksController } from './community-packs.controller.js';
import { CommunityPacksService } from './community-packs.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([CommunityPack])],
  controllers: [CommunityPacksController],
  providers: [CommunityPacksService],
  exports: [CommunityPacksService],
})
export class CommunityPacksModule {}
