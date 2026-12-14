import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { UsersService } from '../users/users.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { JwtPayload } from './jwt.strategy.js';
import { MailService } from './mail.service.js';
import type { GoogleProfile } from './google.strategy.js';

export interface AuthResult {
  accessToken: string;
  user: { id: string; email: string; displayName: string; avatarUrl: string | null };
}

const BCRYPT_ROUNDS = 10;
const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const existingEmail = await this.users.findByEmail(dto.email);
    if (existingEmail) {
      throw new ConflictException('That email is already registered');
    }
    const existingName = await this.users.findByDisplayName(dto.displayName);
    if (existingName) {
      throw new ConflictException('That display name is taken');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.users.create({
      email: dto.email,
      displayName: dto.displayName,
      passwordHash,
    });
    return this.buildResult(user.id, user.email, user.displayName);
  }

  /**
   * Login with email or display name + password (auto-detects by presence of '@').
   */
  async login(dto: LoginDto): Promise<AuthResult> {
    const isEmail = dto.identifier.includes('@');
    const user = isEmail
      ? await this.users.findByEmail(dto.identifier)
      : await this.users.findByDisplayName(dto.identifier);

    // If the user has no password (Google-only account), prevent password login.
    if (!user?.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.buildResult(user.id, user.email, user.displayName);
  }

  /**
   * Find or create an account from a Google OAuth profile.
   * - If googleId matches an existing user → log them in.
   * - If email matches an existing user → link the Google account to it.
   * - Otherwise → create a new account.
   */
  async googleSignIn(profile: GoogleProfile): Promise<AuthResult> {
    // Check by Google ID first (most reliable).
    let user = await this.users.findByGoogleId(profile.googleId);
    if (user) {
      return this.buildResult(user.id, user.email, user.displayName);
    }

    // Check by email (account linking: they registered with email+password first).
    user = await this.users.findByEmail(profile.email);
    if (user) {
      // Link the Google ID to the existing account.
      user = await this.users.update(user.id, { googleId: profile.googleId });
      return this.buildResult(user.id, user.email, user.displayName);
    }

    // New user — generate a unique display name from Google profile.
    const displayName = await this.uniqueDisplayName(profile.firstName);
    user = await this.users.create({
      email: profile.email,
      displayName,
      passwordHash: null, // Google-only account; no password.
      googleId: profile.googleId,
    });
    return this.buildResult(user.id, user.email, user.displayName);
  }

  /** Send a password-reset email. Always responds the same way (no user enumeration). */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (!user) return; // Silently ignore — don't reveal whether email exists.

    const rawToken = randomBytes(32).toString('hex');
    const hashed = hashToken(rawToken);
    const expires = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);

    await this.users.update(user.id, {
      resetPasswordToken: hashed,
      resetPasswordExpires: expires,
    });

    await this.mail.sendPasswordReset(user.email, rawToken);
  }

  /** Consume a valid reset token and set a new password. */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const hashed = hashToken(token);
    const user = await this.users.findByResetToken(hashed);

    if (
      !user ||
      !user.resetPasswordExpires ||
      user.resetPasswordExpires < new Date()
    ) {
      throw new BadRequestException('This reset link is invalid or has expired');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    // Bump tokenIssuedAfter so all existing sessions are immediately revoked.
    await this.users.update(user.id, {
      passwordHash,
      resetPasswordToken: null,
      resetPasswordExpires: null,
      tokenIssuedAfter: nowSeconds(),
    });
  }

  /** Revoke every active session for a user (log out all devices). */
  async revokeAllSessions(userId: string): Promise<void> {
    await this.users.update(userId, { tokenIssuedAfter: nowSeconds() });
  }

  private buildResult(
    id: string,
    email: string,
    displayName: string,
    avatarUrl: string | null = null,
  ): AuthResult {
    const payload: JwtPayload = { sub: id, email };
    return {
      accessToken: this.jwt.sign(payload),
      user: { id, email, displayName, avatarUrl },
    };
  }

  private buildResultWithAvatar(
    id: string,
    email: string,
    displayName: string,
    avatarUrl: string | null,
  ): AuthResult {
    return this.buildResult(id, email, displayName, avatarUrl);
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<AuthResult> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');

    const patch: Partial<{
      email: string;
      displayName: string;
      passwordHash: string;
      avatarUrl: string | null;
    }> = {};

    if (dto.displayName && dto.displayName !== user.displayName) {
      const taken = await this.users.findByDisplayName(dto.displayName);
      if (taken) throw new ConflictException('That display name is taken');
      patch.displayName = dto.displayName;
    }

    if (dto.email && dto.email.toLowerCase() !== user.email) {
      const taken = await this.users.findByEmail(dto.email);
      if (taken) throw new ConflictException('That email is already registered');
      if (!dto.currentPassword) {
        throw new BadRequestException('Current password is required to change email');
      }
      if (!user.passwordHash) {
        throw new BadRequestException('Cannot change email on a Google-linked account without first setting a password');
      }
      const ok = await bcrypt.compare(dto.currentPassword, user.passwordHash);
      if (!ok) throw new UnauthorizedException('Current password is incorrect');
      patch.email = dto.email.toLowerCase();
    }

    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException('Current password is required to set a new password');
      }
      if (!user.passwordHash) {
        // Google-only account setting a password for the first time — no current password needed.
        // But we still received one; ignore it and just set the new password.
      } else {
        const ok = await bcrypt.compare(dto.currentPassword, user.passwordHash);
        if (!ok) throw new UnauthorizedException('Current password is incorrect');
      }
      patch.passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    }

    if (dto.avatarUrl !== undefined) {
      patch.avatarUrl = dto.avatarUrl || null;
    }

    if (Object.keys(patch).length === 0) {
      return this.buildResult(user.id, user.email, user.displayName);
    }

    // If password changed, revoke all existing sessions except the new one
    // we're about to issue below.
    if (patch.passwordHash) {
      (patch as Record<string, unknown>).tokenIssuedAfter = nowSeconds();
    }

    const updated = await this.users.update(user.id, patch);
    return this.buildResultWithAvatar(updated.id, updated.email, updated.displayName, updated.avatarUrl ?? null);
  }

  /** Generate a unique display name, appending a number if taken. */
  private async uniqueDisplayName(base: string): Promise<string> {
    // Sanitize: keep only alphanumeric + underscore, truncate to 15 chars.
    const clean = base.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 15) || 'Player';
    let candidate = clean;
    let attempt = 0;
    while (await this.users.findByDisplayName(candidate)) {
      attempt++;
      const suffix = String(attempt);
      candidate = clean.slice(0, 20 - suffix.length) + suffix;
    }
    return candidate;
  }
}
