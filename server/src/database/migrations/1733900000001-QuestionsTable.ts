import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds the questions table used to serve trivia without calling OpenTDB at
 * runtime. Questions are pre-seeded via the seed:questions script.
 * Source: Open Trivia DB (https://opentdb.com) — CC BY-SA 4.0.
 */
export class QuestionsTable1733900000001 implements MigrationInterface {
  name = 'QuestionsTable1733900000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "questions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "category_id" integer NOT NULL,
        "category_name" character varying NOT NULL,
        "type" character varying NOT NULL,
        "difficulty" character varying NOT NULL,
        "question" text NOT NULL,
        "correct_answer" character varying NOT NULL,
        "incorrect_answers" text NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_questions_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_questions_cat_diff_type"
        ON "questions" ("category_id", "difficulty", "type")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_questions_diff_type"
        ON "questions" ("difficulty", "type")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_questions_diff_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_questions_cat_diff_type"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "questions"`);
  }
}
