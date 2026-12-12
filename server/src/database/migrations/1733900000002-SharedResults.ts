import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SharedResults1733900000002 implements MigrationInterface {
  name = 'SharedResults1733900000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "shared_results" (
        "id"             uuid          NOT NULL DEFAULT uuid_generate_v4(),
        "score"          integer       NOT NULL,
        "correct_count"  integer       NOT NULL,
        "total"          integer       NOT NULL,
        "best_streak"    integer       NOT NULL DEFAULT 0,
        "total_time_ms"  integer       NOT NULL DEFAULT 0,
        "category_name"  varchar       NOT NULL DEFAULT 'General Knowledge',
        "difficulty"     varchar       NOT NULL DEFAULT 'any',
        "mode"           varchar       NOT NULL DEFAULT 'standard',
        "display_name"   varchar                DEFAULT NULL,
        "created_at"     TIMESTAMP     NOT NULL DEFAULT now(),
        CONSTRAINT "PK_shared_results_id" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "shared_results"`);
  }
}
