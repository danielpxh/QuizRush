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

  @OneToMany(() => Score, (score) => score.user)
  scores!: Score[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
