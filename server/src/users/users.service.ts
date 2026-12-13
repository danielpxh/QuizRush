import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email: email.toLowerCase() } });
  }

  findByDisplayName(displayName: string): Promise<User | null> {
    return this.users.findOne({ where: { displayName } });
  }

  findByGoogleId(googleId: string): Promise<User | null> {
    return this.users.findOne({ where: { googleId } });
  }

  findByResetToken(hashedToken: string): Promise<User | null> {
    return this.users.findOne({ where: { resetPasswordToken: hashedToken } });
  }

  create(input: {
    email: string;
    displayName: string;
    passwordHash?: string | null;
    googleId?: string | null;
  }): Promise<User> {
    const user = this.users.create({
      email: input.email.toLowerCase(),
      displayName: input.displayName,
      passwordHash: input.passwordHash ?? null,
      googleId: input.googleId ?? null,
    });
    return this.users.save(user);
  }

  async update(
    id: string,
    patch: Partial<
      Pick<
        User,
        | 'email'
        | 'displayName'
        | 'passwordHash'
        | 'resetPasswordToken'
        | 'resetPasswordExpires'
        | 'googleId'
        | 'tokenIssuedAfter'
      >
    >,
  ): Promise<User> {
    await this.users.update(id, patch);
    return this.users.findOneOrFail({ where: { id } });
  }
}
