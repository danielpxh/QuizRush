import { describe, expect, it } from 'vitest';
import offline from '../../src/data/offlineQuestions.json';
import { LOCAL_QUESTIONS } from '../../src/data/localQuestions';
import fixes from '../../src/data/questionFixes.json';
import { isHidden } from '../../src/services/questionFixes';
import { CATEGORIES } from '../../src/services/triviaApi';

interface Row { category: string; question: string; correct_answer: string }
const all = [...LOCAL_QUESTIONS, ...(offline as Row[])] as Row[];

describe('bundled question data', () => {
  it('only uses categories the app offers', () => {
    const known = new Set(CATEGORIES.map((c) => c.name));
    const unknown = new Set(
      all.map((q) => q.category).filter((c) => !known.has(c) && !/^(Entertainment|Politics|Art|Celebrities|Vehicles|Science: Gadgets)/.test(c))
    );
    expect([...unknown]).toEqual([]);
  });

  it('keeps no question that has been marked as misfiled', () => {
    expect(all.filter((q) => isHidden(q.question)).map((q) => q.question)).toEqual([]);
  });

  it('has no questions about mathematicians in Mathematics', () => {
    const people = /\b(who (proved|invented|discovered|developed|created)|mathematician|died in a duel|fields medal|euler|galois|archimedes|newton)\b/i;
    const bad = all.filter((q) => q.category === 'Science: Mathematics' && people.test(q.question));
    expect(bad.map((q) => q.question)).toEqual([]);
  });

  it('has no physics, weather or code questions in Mathematics', () => {
    const offTopic = /(temperature|millibar|displacement|enigma|zeptometre|metric prefix|E = MC)/i;
    const bad = all.filter((q) => q.category === 'Science: Mathematics' && offTopic.test(q.question));
    expect(bad.map((q) => q.question)).toEqual([]);
  });

  it('every moved question points at a real category', () => {
    const names = new Set(CATEGORIES.map((c) => c.name));
    for (const m of fixes.move) expect(names.has(m.categoryName)).toBe(true);
  });
});
