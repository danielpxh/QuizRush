import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Add password-reset token fields and googleId to the users table.
 * - resetPasswordToken: hashed token stored server-side (never the raw token)
 * - resetPasswordExpires: token expiry timestamp
 * - googleId: Google OAuth sub — nullable, unique when present
 * - passwordHash: made nullable to support Google-only accounts (no password)
 */
export class AuthExtensions1733900000003 implements MigrationInterface {
  name = 'AuthExtensions1733900000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Password reset
    await queryRunner.query(`
      ALTER TABLE "users"
        ADD COLUMN IF NOT EXISTS "reset_password_token" character varying,
        ADD COLUMN IF NOT EXISTS "reset_password_expires" TIMESTAMP
    `);

    // Google OAuth
    await queryRunner.query(`
      ALTER TABLE "users"
        ADD COLUMN IF NOT EXISTS "google_id" character varying
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_users_googleId"
        ON "users" ("google_id")
        WHERE "google_id" IS NOT NULL
    `);

    // Allow null password_hash for Google-only accounts
    await queryRunner.query(`
      ALTER TABLE "users"
        ALTER COLUMN "password_hash" DROP NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "password_hash" SET NOT NULL`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_users_googleId"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "google_id"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "reset_password_expires"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "reset_password_token"`);
  }
}
