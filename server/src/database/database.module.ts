import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { AppConfig } from '../config/configuration.js';
import { Score } from '../scores/score.entity.js';
import { SharedResult } from '../scores/shared-result.entity.js';
import { User } from '../users/user.entity.js';
import { Question } from '../questions/question.entity.js';
import { CommunityPack } from '../community-packs/community-pack.entity.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const db = config.get('database', { infer: true });
        const common = {
          type: 'postgres' as const,
          entities: [User, Score, SharedResult, Question, CommunityPack],
          synchronize: db.synchronize,
          autoLoadEntities: true,
          // Cloud providers present certs that aren't in the default CA list;
          // rejectUnauthorized:false is the standard client setting for them.
          ...(db.ssl ? { ssl: { rejectUnauthorized: false } } : {}),
        };
        // Prefer a single DATABASE_URL (e.g. Neon/Railway/Render) when present.
        return db.url
          ? { ...common, url: db.url }
          : {
              ...common,
              host: db.host,
              port: db.port,
              username: db.username,
              password: db.password,
              database: db.name,
            };
      },
    }),
  ],
})
export class DatabaseModule {}
