import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { JwtPayload } from './jwt.strategy.js';

export interface AuthResult {
  accessToken: string;
  user: { id: string; email: string; displayName: string };
}

const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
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

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.users.findByEmail(dto.email);
    const ok = user && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!user || !ok) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.buildResult(user.id, user.email, user.displayName);
  }

  private buildResult(
    id: string,
    email: string,
    displayName: string,
  ): AuthResult {
    const payload: JwtPayload = { sub: id, email };
    return {
      accessToken: this.jwt.sign(payload),
      user: { id, email, displayName },
    };
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<AuthResult> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');

    const patch: Partial<{ email: string; displayName: string; passwordHash: string }> = {};

    if (dto.displayName && dto.displayName !== user.displayName) {
      const taken = await this.users.findByDisplayName(dto.displayName);
      if (taken) throw new ConflictException('That display name is taken');
      patch.displayName = dto.displayName;
    }

    if (dto.email && dto.email.toLowerCase() !== user.email) {
      const taken = await this.users.findByEmail(dto.email);
      if (taken) throw new ConflictException('That email is already registered');
      // Require current password to change email.
      if (!dto.currentPassword) {
        throw new BadRequestException('Current password is required to change email');
      }
      const ok = await bcrypt.compare(dto.currentPassword, user.passwordHash);
      if (!ok) throw new UnauthorizedException('Current password is incorrect');
      patch.email = dto.email.toLowerCase();
    }

    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException('Current password is required to set a new password');
      }
      const ok = await bcrypt.compare(dto.currentPassword, user.passwordHash);
      if (!ok) throw new UnauthorizedException('Current password is incorrect');
      patch.passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    }

    if (Object.keys(patch).length === 0) {
      // Nothing changed — return current state.
      return this.buildResult(user.id, user.email, user.displayName);
    }

    const updated = await this.users.update(user.id, patch);
    return this.buildResult(updated.id, updated.email, updated.displayName);
  }
}
