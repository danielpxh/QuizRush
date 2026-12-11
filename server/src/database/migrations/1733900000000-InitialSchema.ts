import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Initial schema: users and scores, matching the current entities. Run this in
 * production instead of DB_SYNCHRONIZE=true.
 */
export class InitialSchema1733900000000 implements MigrationInterface {
  name = 'InitialSchema1733900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "displayName" character varying NOT NULL,
        "password_hash" character varying NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "UQ_users_displayName" UNIQUE ("displayName"),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "scores" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "score" integer NOT NULL,
        "correct_count" integer NOT NULL,
        "total" integer NOT NULL,
        "best_streak" integer NOT NULL DEFAULT 0,
        "total_time_ms" integer NOT NULL DEFAULT 0,
        "category_name" character varying NOT NULL DEFAULT 'Any Category',
        "difficulty" character varying NOT NULL DEFAULT 'any',
        "mode" character varying NOT NULL DEFAULT 'standard',
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "userId" uuid,
        CONSTRAINT "PK_scores_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "scores"
        ADD CONSTRAINT "FK_scores_user"
        FOREIGN KEY ("userId") REFERENCES "users"("id")
        ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    // Indexes matching the entity @Index decorators (hot read paths).
    await queryRunner.query(
      `CREATE INDEX "IDX_scores_user_createdAt" ON "scores" ("userId", "created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_scores_mode_createdAt" ON "scores" ("mode", "created_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_scores_mode_createdAt"`);
    await queryRunner.query(`DROP INDEX "IDX_scores_user_createdAt"`);
    await queryRunner.query(
      `ALTER TABLE "scores" DROP CONSTRAINT "FK_scores_user"`,
    );
    await queryRunner.query(`DROP TABLE "scores"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
