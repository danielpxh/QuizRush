import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Score } from '../src/scores/score.entity.js';
import { LeaderboardService } from '../src/leaderboard/leaderboard.service.js';

describe('LeaderboardService', () => {
  let service: LeaderboardService;

  // A chainable query-builder stub capturing the last call arguments.
  const qb = {
    innerJoin: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    groupBy: vi.fn().mockReturnThis(),
    addGroupBy: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    getRawMany: vi.fn(),
  };
  const repo = { createQueryBuilder: vi.fn(() => qb) };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        LeaderboardService,
        { provide: getRepositoryToken(Score), useValue: repo },
      ],
    }).compile();
    service = moduleRef.get(LeaderboardService);
  });

  it('maps rows into ranked entries', async () => {
    qb.getRawMany.mockResolvedValue([
      { userId: 'u1', displayName: 'alice', bestScore: '2000', games: '5' },
      { userId: 'u2', displayName: 'bob', bestScore: '1500', games: '3' },
    ]);

    const result = await service.top('all');
    expect(result).toEqual([
      { rank: 1, userId: 'u1', displayName: 'alice', bestScore: 2000, games: 5 },
      { rank: 2, userId: 'u2', displayName: 'bob', bestScore: 1500, games: 3 },
    ]);
    // Practice runs are always excluded.
    expect(qb.where).toHaveBeenCalledWith('s.mode != :practice', {
      practice: 'practice',
    });
  });

  it('applies a 7-day window only for the weekly period', async () => {
    qb.getRawMany.mockResolvedValue([]);

    await service.top('all');
    expect(qb.andWhere).not.toHaveBeenCalled();

    await service.top('weekly');
    expect(qb.andWhere).toHaveBeenCalledWith(
      's.created_at >= :weekAgo',
      expect.objectContaining({ weekAgo: expect.any(Date) }),
    );
  });
});
