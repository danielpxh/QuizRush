import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import { Score } from '../scores/score.entity.js';
import { SharedResult } from '../scores/shared-result.entity.js';
import { User } from '../users/user.entity.js';
import { Question } from '../questions/question.entity.js';
import { CommunityPack } from '../community-packs/community-pack.entity.js';

// The migration CLI runs outside Nest, so load .env ourselves.
loadEnv();

/**
 * Standalone TypeORM DataSource used by the migration CLI (not by the running
 * app — the app wires TypeORM through DatabaseModule). Reads the same env.
 */
const url = process.env.DATABASE_URL;

export default new DataSource({
  type: 'postgres',
  ...(url
    ? { url }
    : {
        host: process.env.DB_HOST ?? 'localhost',
        port: parseInt(process.env.DB_PORT ?? '5432', 10),
        username: process.env.DB_USERNAME ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'postgres',
        database: process.env.DB_NAME ?? 'quizrush',
      }),
  ...(url || process.env.DB_SSL === 'true'
    ? { ssl: { rejectUnauthorized: false } }
    : {}),
  entities: [User, Score, SharedResult, Question, CommunityPack],
  migrations: ['src/database/migrations/*.ts'],
});
