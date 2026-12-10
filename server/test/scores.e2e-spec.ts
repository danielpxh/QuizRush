import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard.js';
import { ScoresController } from '../src/scores/scores.controller.js';
import { ScoresService } from '../src/scores/scores.service.js';

describe('Scores (e2e)', () => {
  let app: INestApplication<App>;

  const scoresService = {
    create: vi.fn(),
    findForUser: vi.fn(),
  };

  beforeEach(async () => {
    scoresService.create.mockReset();
    scoresService.findForUser.mockReset();

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [ScoresController],
      providers: [{ provide: ScoresService, useValue: scoresService }],
    })
      // Simulate an authenticated user on every request.
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (ctx: {
          switchToHttp: () => { getRequest: () => { user: unknown } };
        }) => {
          ctx.switchToHttp().getRequest().user = {
            id: 'u1',
            email: 'a@b.com',
            displayName: 'player',
          };
          return true;
        },
      })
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

  it('accepts a valid score submission for the current user', async () => {
    scoresService.create.mockResolvedValue({ id: 's1' });
    await request(app.getHttpServer())
      .post('/scores')
      .send({ score: 1500, correctCount: 8, total: 10, bestStreak: 4 })
      .expect(201);

    expect(scoresService.create).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ score: 1500, correctCount: 8, total: 10 }),
    );
  });

  it('rejects a negative score', async () => {
    await request(app.getHttpServer())
      .post('/scores')
      .send({ score: -5, correctCount: 1, total: 10 })
      .expect(400);
  });

  it('rejects an out-of-range difficulty', async () => {
    await request(app.getHttpServer())
      .post('/scores')
      .send({ score: 10, correctCount: 1, total: 10, difficulty: 'impossible' })
      .expect(400);
  });

  it('returns the current user history', async () => {
    scoresService.findForUser.mockResolvedValue([{ id: 's1' }, { id: 's2' }]);
    const res = await request(app.getHttpServer()).get('/scores/me').expect(200);
    expect(res.body).toHaveLength(2);
    expect(scoresService.findForUser).toHaveBeenCalledWith('u1');
  });
});
