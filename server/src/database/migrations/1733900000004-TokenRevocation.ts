import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Add token_issued_after to users.
 * Any JWT with iat < this value is treated as revoked.
 * Defaults to 0 so all existing tokens remain valid.
 */
export class TokenRevocation1733900000004 implements MigrationInterface {
  name = 'TokenRevocation1733900000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
        ADD COLUMN IF NOT EXISTS "token_issued_after" integer NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users" DROP COLUMN IF EXISTS "token_issued_after"
    `);
  }
}
