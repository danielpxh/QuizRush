import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Score } from '../scores/score.entity.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ unique: true })
  email!: string;

  @Index({ unique: true })
  @Column({ unique: true })
  displayName!: string;

  /** Null for Google-only accounts (no password set). */
  @Column({ name: 'password_hash', type: 'varchar', nullable: true, default: null })
  passwordHash!: string | null;

  /** Hashed reset token (SHA-256 of the raw token sent by email). */
  @Column({ name: 'reset_password_token', type: 'varchar', nullable: true, default: null })
  resetPasswordToken!: string | null;

  /** Expiry for the reset token. */
  @Column({ name: 'reset_password_expires', type: 'timestamp', nullable: true, default: null })
  resetPasswordExpires!: Date | null;

  /** Google OAuth subject ID. Null for email/password-only accounts. */
  @Index({ unique: true, where: '"google_id" IS NOT NULL' } as never)
  @Column({ name: 'google_id', type: 'varchar', nullable: true, default: null })
  googleId!: string | null;

  /**
   * All tokens issued before this timestamp are considered revoked.
   * Bumped on password change or "log out all devices". Stored as Unix
   * seconds (integer) to match the JWT `iat` claim format.
   */
  @Column({ name: 'token_issued_after', type: 'integer', default: 0 })
  tokenIssuedAfter!: number;

  @OneToMany(() => Score, (score) => score.user)
  scores!: Score[];

  /** Cloudinary CDN URL for the user's profile picture. */
  @Column({ name: 'avatar_url', type: 'varchar', nullable: true, default: null })
  avatarUrl!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
