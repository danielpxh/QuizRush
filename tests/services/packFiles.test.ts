import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CSV_TEMPLATE, parsePackFile, toCsv, toXlsx, xlsxTemplate,
} from '../../src/services/packFiles';
import type { CustomPack } from '../../src/types/quiz';

const bytes = (s: string) => new TextEncoder().encode(s);
const sample = (name: string) => new Uint8Array(readFileSync(`samples/import/${name}`));

/** What a player would see, without ids and timestamps. */
const content = (packs: CustomPack[]) =>
  packs.flatMap((p) => p.questions).map((q) => [q.question, q.type, q.correctAnswer, q.incorrectAnswers]);

describe('importing the sample files', () => {
  it.each([
    'sample.xlsx', 'sample-kahoot-style.xlsx', 'sample.ods', 'sample.csv', 'sample.tsv',
    'sample-quizrush.json', 'sample-opentdb.json', 'sample-aiken.txt',
  ])('%s', async (name) => {
    const result = await parsePackFile(name, sample(name));
    const questions = result.packs[0].questions;
    expect(questions.map((q) => q.correctAnswer)).toEqual(['Tokyo', 'Mars', 'True']);
    expect(questions.map((q) => q.type)).toEqual(['multiple', 'multiple', 'boolean']);
    expect([...questions[0].incorrectAnswers].sort()).toEqual(['Kyoto', 'Nagoya', 'Osaka']);
    expect([result.duplicates, result.incomplete]).toEqual([0, 0]);
  });
});

describe('export then import', () => {
  const tricky = 'question,correct,wrong1\n"Say ""hi"" & <bye>, 日本?","a,b",=1+1';

  it.each(['json', 'csv', 'xlsx'])('keeps every question through %s', async (format) => {
    const { packs } = await parsePackFile('x.csv', bytes(tricky));
    const file =
      format === 'xlsx' ? toXlsx(packs) : bytes(format === 'csv' ? toCsv(packs) : JSON.stringify(packs));
    const again = await parsePackFile(`x.${format}`, file);
    expect(content(again.packs)).toEqual(content(packs));
  });

  it('gives templates that import as they are', async () => {
    for (const [name, file] of [['t.csv', bytes(CSV_TEMPLATE)], ['t.xlsx', xlsxTemplate()]] as const) {
      expect((await parsePackFile(name, file)).packs[0].questions).toHaveLength(2);
    }
  });
});

describe('bad input', () => {
  it('skips repeats and incomplete questions, and says how many', async () => {
    const q = { question: 'Who wrote &quot;Emma&quot;?', correct_answer: 'Austen', incorrect_answers: ['Eliot'] };
    const r = await parsePackFile('o.json', bytes(JSON.stringify({ results: [q, q, { question: 'No answer' }] })));
    expect(r.packs[0].questions[0].question).toBe('Who wrote "Emma"?');
    expect([r.duplicates, r.incomplete]).toEqual([1, 1]);
  });

  it.each(['bad.csv', 'bad.json', 'bad.xlsx', 'bad.ods', 'bad.txt'])('rejects %s', async (name) => {
    await expect(parsePackFile(name, bytes('{oops,1\n2'))).rejects.toThrow();
  });
});
