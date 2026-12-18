import { describe, expect, it } from 'vitest';
import { generateMathQuestions, MATH_CATEGORY, type Rng } from '../../src/services/mathQuestions';

/** Small seeded generator so a failure can be repeated. */
function seeded(seed: number): Rng {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const plain = (s: string) => s.replace(/\u2212/g, '-').replace(/\u00d7/g, '*').replace(/\u00f7/g, '/');

describe('generateMathQuestions', () => {
  it('returns the number asked for, all in the Mathematics category', () => {
    const qs = generateMathQuestions(30, { difficulty: 'any', type: 'any' }, seeded(1));
    expect(qs).toHaveLength(30);
    expect(qs.every((q) => q.category === MATH_CATEGORY)).toBe(true);
  });

  it('never repeats a question in one quiz', () => {
    const qs = generateMathQuestions(50, { difficulty: 'any', type: 'any' }, seeded(2));
    expect(new Set(qs.map((q) => q.question)).size).toBe(50);
  });

  it('builds valid questions for every difficulty and type', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      for (const type of ['multiple', 'boolean'] as const) {
        const qs = generateMathQuestions(60, { difficulty, type }, seeded(7));
        expect(qs.length).toBeGreaterThan(20);
        for (const q of qs) {
          expect(q.difficulty).toBe(difficulty);
          expect(q.type).toBe(type);
          expect(q.answers).toContain(q.correctAnswer);
          expect(new Set(q.answers).size).toBe(q.answers.length);
          expect(q.answers.length).toBe(type === 'multiple' ? 4 : 2);
          expect(q.question).not.toMatch(/NaN|undefined|Infinity/);
          expect(q.answers.join(' ')).not.toMatch(/NaN|undefined|Infinity/);
        }
      }
    }
  });

  it('gets plain arithmetic right', () => {
    let checked = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const q of generateMathQuestions(40, { difficulty: 'any', type: 'multiple' }, seeded(seed))) {
        const m = plain(q.question).match(/^What is ([\d\s+*/()-]+)\?$/);
        if (!m) continue;
        // eslint-disable-next-line no-new-func
        const expected = Function(`return (${m[1]})`)() as number;
        expect(plain(q.correctAnswer)).toBe(String(expected));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('writes true/false claims whose label matches the maths', () => {
    let checked = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const q of generateMathQuestions(40, { difficulty: 'any', type: 'boolean' }, seeded(seed))) {
        const m = plain(q.question).match(/^True or false: ([\d\s+*/()-]+) = (-?\d+)\.$/);
        if (!m) continue;
        // eslint-disable-next-line no-new-func
        const real = Function(`return (${m[1]})`)() as number;
        expect(q.correctAnswer).toBe(real === Number(m[2]) ? 'True' : 'False');
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(30);
  });

  it('solves the equations it sets', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const q of generateMathQuestions(60, { difficulty: 'medium', type: 'multiple' }, seeded(seed))) {
        const m = plain(q.question).match(/^Solve for x: (\d+)x \+ (\d+) = (\d+)$/);
        if (!m) continue;
        const [a, b, c] = [Number(m[1]), Number(m[2]), Number(m[3])];
        expect(a * Number(plain(q.correctAnswer)) + b).toBe(c);
      }
    }
  });

  it('gives quadratic solutions that really solve the equation', () => {
    let checked = 0;
    for (let seed = 1; seed <= 60; seed++) {
      for (const q of generateMathQuestions(60, { difficulty: 'hard', type: 'multiple' }, seeded(seed))) {
        const m = plain(q.question).match(/^What are the solutions of x\u00b2 ([+-]) (\d*)x ([+-]) (\d+) = 0\?$/);
        if (!m) continue;
        const b = (m[1] === '-' ? -1 : 1) * Number(m[2] || 1);
        const c = (m[3] === '-' ? -1 : 1) * Number(m[4]);
        const roots = (plain(q.correctAnswer).match(/-?\d+/g) ?? []).map(Number);
        expect(roots).toHaveLength(2);
        for (const x of roots) expect(x * x + b * x + c).toBe(0);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(10);
  });
});
