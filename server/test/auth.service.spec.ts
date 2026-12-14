import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from '../src/auth/auth.service.js';
import { MailService } from '../src/auth/mail.service.js';
import { UsersService } from '../src/users/users.service.js';
import type { User } from '../src/users/user.entity.js';

describe('AuthService', () => {
  let auth: AuthService;

  const users = {
    findByEmail: vi.fn(),
    findByDisplayName: vi.fn(),
    create: vi.fn(),
  };
  const jwt = { sign: vi.fn(() => 'signed-token') };
  const mail = { sendPasswordReset: vi.fn(async () => undefined) };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: users },
        { provide: JwtService, useValue: jwt },
        { provide: MailService, useValue: mail },
      ],
    }).compile();
    auth = moduleRef.get(AuthService);
  });

  describe('register', () => {
    it('hashes the password and returns a token', async () => {
      users.findByEmail.mockResolvedValue(null);
      users.findByDisplayName.mockResolvedValue(null);
      users.create.mockImplementation(async (input: { passwordHash: string }) => ({
        id: 'u1',
        email: 'a@b.com',
        displayName: 'player',
        passwordHash: input.passwordHash,
      }));

      const result = await auth.register({
        email: 'a@b.com',
        displayName: 'player',
        password: 'password1',
      });

      expect(result.accessToken).toBe('signed-token');
      expect(result.user).toMatchObject({ id: 'u1', displayName: 'player' });
      // The stored hash must not be the plaintext password.
      const created = users.create.mock.calls[0][0] as { passwordHash: string };
      expect(created.passwordHash).not.toBe('password1');
      expect(await bcrypt.compare('password1', created.passwordHash)).toBe(true);
    });

    it('rejects a duplicate email', async () => {
      users.findByEmail.mockResolvedValue({ id: 'existing' } as User);
      await expect(
        auth.register({ email: 'a@b.com', displayName: 'player', password: 'password1' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('rejects a duplicate display name', async () => {
      users.findByEmail.mockResolvedValue(null);
      users.findByDisplayName.mockResolvedValue({ id: 'existing' } as User);
      await expect(
        auth.register({ email: 'a@b.com', displayName: 'taken', password: 'password1' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('login', () => {
    it('returns a token for valid credentials', async () => {
      const passwordHash = await bcrypt.hash('password1', 10);
      users.findByEmail.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        displayName: 'player',
        passwordHash,
      } as User);

      const result = await auth.login({ identifier: 'a@b.com', password: 'password1' });
      expect(result.accessToken).toBe('signed-token');
    });

    it('rejects a wrong password', async () => {
      const passwordHash = await bcrypt.hash('password1', 10);
      users.findByEmail.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        displayName: 'player',
        passwordHash,
      } as User);

      await expect(
        auth.login({ identifier: 'a@b.com', password: 'wrongpass' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects an unknown email', async () => {
      users.findByEmail.mockResolvedValue(null);
      await expect(
        auth.login({ identifier: 'missing@b.com', password: 'password1' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
