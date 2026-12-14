import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Score } from '../src/scores/score.entity.js';
import { SharedResult } from '../src/scores/shared-result.entity.js';
import { ScoresService } from '../src/scores/scores.service.js';

describe('ScoresService', () => {
  let service: ScoresService;

  const repo = {
    create: vi.fn((v: unknown) => v),
    save: vi.fn(async (v: unknown) => ({ id: 's1', ...(v as object) })),
    find: vi.fn(),
    findOne: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ScoresService,
        { provide: getRepositoryToken(Score), useValue: repo },
        { provide: getRepositoryToken(SharedResult), useValue: repo },
      ],
    }).compile();
    service = moduleRef.get(ScoresService);
  });

  it('creates a score linked to the user with defaults applied', async () => {
    await service.create('u1', { score: 500, correctCount: 5, total: 10 });
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        user: { id: 'u1' },
        score: 500,
        mode: 'standard',
        difficulty: 'any',
        bestStreak: 0,
      }),
    );
    expect(repo.save).toHaveBeenCalledOnce();
  });

  it('rejects correctCount greater than total', async () => {
    await expect(
      service.create('u1', { score: 500, correctCount: 11, total: 10 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('queries the newest scores for a user', async () => {
    repo.find.mockResolvedValue([]);
    await service.findForUser('u1');
    expect(repo.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { user: { id: 'u1' } },
        order: { createdAt: 'DESC' },
        take: 50,
      }),
    );
  });
});
