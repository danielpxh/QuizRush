import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AuthController } from '../src/auth/auth.controller.js';
import { AuthService } from '../src/auth/auth.service.js';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard.js';

/**
 * Exercises the auth HTTP layer (routing + validation + service wiring) with
 * the AuthService mocked, so no database or JWT secret is required.
 */
describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  const authService = {
    register: vi.fn(),
    login: vi.fn(),
  };

  beforeEach(async () => {
    authService.register.mockReset();
    authService.login.mockReset();

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    })
      // The /auth/me guard isn't under test here; allow it through.
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('registers a valid user and returns a token', async () => {
    authService.register.mockResolvedValue({
      accessToken: 'tok',
      user: { id: '1', email: 'a@b.com', displayName: 'player' },
    });

    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'a@b.com', displayName: 'player', password: 'password1' })
      .expect(201);

    expect(res.body.accessToken).toBe('tok');
    expect(authService.register).toHaveBeenCalledOnce();
  });

  it('rejects an invalid email', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'not-an-email', displayName: 'player', password: 'password1' })
      .expect(400);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('rejects a too-short password', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'a@b.com', displayName: 'player', password: 'short' })
      .expect(400);
  });

  it('rejects unknown extra fields', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'a@b.com',
        displayName: 'player',
        password: 'password1',
        isAdmin: true,
      })
      .expect(400);
  });

  it('logs in and returns 200 with a token', async () => {
    authService.login.mockResolvedValue({
      accessToken: 'tok2',
      user: { id: '1', email: 'a@b.com', displayName: 'player' },
    });

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'a@b.com', password: 'password1' })
      .expect(200);

    expect(res.body.accessToken).toBe('tok2');
  });
});
