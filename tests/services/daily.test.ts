import { describe, expect, it } from 'vitest';
import {
  advanceDaily,
  dailyConfig,
  previousDayKey,
  todayKey
} from '../../src/services/daily';

describe('todayKey / previousDayKey', () => {
  it('formats a date as YYYY-MM-DD', () => {
    expect(todayKey(new Date(2026, 11, 9))).toBe('2026-12-09');
    expect(todayKey(new Date(2026, 0, 1))).toBe('2026-01-01');
  });

  it('computes the previous day, crossing month and year boundaries', () => {
    expect(previousDayKey('2026-12-09')).toBe('2026-12-08');
    expect(previousDayKey('2026-03-01')).toBe('2026-02-28');
    expect(previousDayKey('2026-01-01')).toBe('2025-12-31');
  });
});

describe('dailyConfig', () => {
  it('is deterministic for the same day', () => {
    const a = dailyConfig('2026-12-09');
    const b = dailyConfig('2026-12-09');
    expect(a).toEqual(b);
  });

  it('always picks a concrete category (never "Any") and tags the mode', () => {
    for (const key of ['2026-12-09', '2026-01-01', '2026-06-15', '2027-02-28']) {
      const cfg = dailyConfig(key);
      expect(cfg.categoryId).toBeGreaterThan(0);
      expect(cfg.mode).toBe('daily');
      expect(cfg.amount).toBe(10);
    }
  });

  it('varies across different days', () => {
    const keys = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
    const signatures = keys.map((k) => {
      const c = dailyConfig(k);
      return `${c.categoryId}-${c.difficulty}`;
    });
    // Not all four days should be identical.
    expect(new Set(signatures).size).toBeGreaterThan(1);
  });
});

describe('advanceDaily', () => {
  const base = { lastCompletedDay: null, streak: 0, lastScore: 0 };

  it('starts a streak at 1 on the first completion', () => {
    const next = advanceDaily(base, '2026-12-09', 500);
    expect(next).toEqual({
      lastCompletedDay: '2026-12-09',
      streak: 1,
      lastScore: 500
    });
  });

  it('increments the streak when the previous day was completed', () => {
    const prev = { lastCompletedDay: '2026-12-08', streak: 3, lastScore: 400 };
    const next = advanceDaily(prev, '2026-12-09', 900);
    expect(next.streak).toBe(4);
    expect(next.lastScore).toBe(900);
  });

  it('resets the streak when a day was skipped', () => {
    const prev = { lastCompletedDay: '2026-12-06', streak: 5, lastScore: 400 };
    const next = advanceDaily(prev, '2026-12-09', 100);
    expect(next.streak).toBe(1);
  });

  it('keeps the streak and best score on a same-day replay', () => {
    const prev = { lastCompletedDay: '2026-12-09', streak: 2, lastScore: 700 };
    const replayLower = advanceDaily(prev, '2026-12-09', 300);
    expect(replayLower.streak).toBe(2);
    expect(replayLower.lastScore).toBe(700); // keeps the higher score

    const replayHigher = advanceDaily(prev, '2026-12-09', 1000);
    expect(replayHigher.lastScore).toBe(1000);
  });
});
