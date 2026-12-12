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

  create(input: {
    email: string;
    displayName: string;
    passwordHash: string;
  }): Promise<User> {
    const user = this.users.create({
      email: input.email.toLowerCase(),
      displayName: input.displayName,
      passwordHash: input.passwordHash,
    });
    return this.users.save(user);
  }

  async update(
    id: string,
    patch: Partial<Pick<User, 'email' | 'displayName' | 'passwordHash'>>,
  ): Promise<User> {
    await this.users.update(id, patch);
    return this.users.findOneOrFail({ where: { id } });
  }
}
