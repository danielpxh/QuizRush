/**
 * Reading and writing custom packs as files.
 * Reads JSON, CSV, TSV, Excel (.xlsx), OpenDocument (.ods) and Aiken (.txt).
 */
import type { CustomPack, CustomQuestion, Difficulty } from '../types/quiz';
import { isQuestionComplete, newPack, newQuestion } from './customPacks';
import { readOds, readXlsx, writeXlsx } from './spreadsheet';

export interface ImportResult {
  packs: CustomPack[];
  /** Questions left out because the same pack already had them. */
  duplicates: number;
  /** Questions left out because the text or an answer was missing. */
  incomplete: number;
}

const CSV_HEADER = ['pack', 'question', 'correct', 'wrong1', 'wrong2', 'wrong3', 'difficulty'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** File types the import picker offers. */
export const IMPORT_ACCEPT = '.json,.csv,.tsv,.txt,.xlsx,.ods';

export const CSV_TEMPLATE = [
  CSV_HEADER.join(','),
  'My quiz,What is the capital of Japan?,Tokyo,Kyoto,Osaka,Nagoya,easy',
  'My quiz,The Pacific is the largest ocean.,True,,,,easy',
].join('\r\n');

type Raw = Record<string, unknown>;

const text = (v: unknown): string =>
  typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v).trim() : '';

/** Open Trivia DB returns HTML entities such as &quot; in its JSON. */
function decode(s: string): string {
  if (!s.includes('&')) return s;
  const doc = new DOMParser().parseFromString(s.replace(/</g, '&lt;'), 'text/html');
  return doc.documentElement.textContent ?? s;
}

/** Accepts both QuizRush field names and Open Trivia DB field names. */
function toQuestion(raw: Raw): CustomQuestion {
  let correct = decode(text(raw.correctAnswer ?? raw.correct_answer ?? raw.correct));
  const list = raw.incorrectAnswers ?? raw.incorrect_answers;
  const wrong = (Array.isArray(list) ? list : [raw.wrong1, raw.wrong2, raw.wrong3])
    .map((a) => decode(text(a)))
    .filter(Boolean);

  const isTrueFalse =
    raw.type === 'boolean' ||
    (/^(true|false)$/i.test(correct) && wrong.every((a) => /^(true|false)$/i.test(a)));
  if (isTrueFalse && correct) correct = correct.toLowerCase() === 'false' ? 'False' : 'True';

  const difficulty = text(raw.difficulty).toLowerCase();
  return {
    ...newQuestion(),
    type: isTrueFalse ? 'boolean' : 'multiple',
    difficulty: (['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'easy') as Difficulty,
    question: decode(text(raw.question)),
    correctAnswer: correct,
    incorrectAnswers: isTrueFalse ? [] : wrong,
  };
}

function build(groups: Array<{ name: string; questions: Raw[] }>): ImportResult {
  const result: ImportResult = { packs: [], duplicates: 0, incomplete: 0 };
  for (const group of groups) {
    const seen = new Set<string>();
    const questions: CustomQuestion[] = [];
    for (const raw of group.questions) {
      const q = toQuestion(raw ?? {});
      const key = q.question.toLowerCase().replace(/\s+/g, ' ');
      if (!isQuestionComplete(q)) result.incomplete++;
      else if (seen.has(key)) result.duplicates++;
      else {
        seen.add(key);
        questions.push(q);
      }
    }
    if (questions.length) result.packs.push({ ...newPack(group.name), questions });
  }
  return result;
}

/** Split CSV text into rows, honouring quoted cells. */
function delimitedRows(input: string, separator?: string): string[][] {
  const src = input.replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/, 1)[0];
  // Excel in some regions saves CSV with semicolons.
  const sep = separator ?? (firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',');
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === sep) { rows[rows.length - 1].push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      rows[rows.length - 1].push(cell);
      cell = '';
      rows.push([]);
    } else cell += c;
  }
  rows[rows.length - 1].push(cell);
  return rows.filter((r) => r.some((v) => v.trim()));
}

/** Which columns hold what. Also understands Kahoot-style "Answer 1..4" sheets. */
function readColumns(header: string[]) {
  const names = header.map((h) => h.trim().toLowerCase());
  const find = (test: RegExp) => names.findIndex((n) => test.test(n));
  const all = (test: RegExp) => names.flatMap((n, i) => (test.test(n) ? [i] : []));
  return {
    pack: find(/^pack$/),
    question: find(/^question(?!\s*(type|number|no\b|#))/),
    correct: find(/^(correct|answer$|right answer)/),
    wrong: all(/^(wrong|incorrect)/),
    options: all(/^((answer|option|choice)\s*\d|[a-d]$)/),
    difficulty: find(/^difficulty/),
  };
}

/** Turn spreadsheet rows into packs. Returns null when there is no header row. */
function parseTable(rows: string[][], fallbackName: string): ImportResult | null {
  // Templates often have title rows above the header.
  const start = rows.slice(0, 20).findIndex((row) => {
    const c = readColumns(row);
    return c.question >= 0 && c.correct >= 0;
  });
  if (start < 0) return null;
  const col = readColumns(rows[start]);
  const groups = new Map<string, Raw[]>();

  for (const row of rows.slice(start + 1)) {
    // Drop the apostrophe that toCsv adds in front of formula-like cells.
    const cell = (i: number) => (i < 0 ? '' : (row[i] ?? '').replace(/^'(?=[=+\-@])/, '').trim());
    let correct = cell(col.correct);
    let wrong = col.wrong.map(cell).filter(Boolean);

    if (col.options.length) {
      const options = col.options.map(cell);
      // "Correct answer" may be the text itself, a number (2 or "1,3") or a letter.
      const marks = correct.toUpperCase().split(/[,; ]+/).filter(Boolean);
      const picked = options.includes(correct)
        ? [options.indexOf(correct)]
        : marks.map((m) => (/^[A-D]$/.test(m) ? m.charCodeAt(0) - 65 : Number(m) - 1));
      correct = options[picked[0]] ?? '';
      wrong = options.filter((o, i) => o && !picked.includes(i));
    }

    if (!cell(col.question) && !correct) continue;
    const name = cell(col.pack) || fallbackName;
    const raw: Raw = {
      question: cell(col.question),
      correctAnswer: correct,
      incorrectAnswers: wrong,
      difficulty: cell(col.difficulty),
    };
    groups.set(name, [...(groups.get(name) ?? []), raw]);
  }
  return build([...groups].map(([name, questions]) => ({ name, questions })));
}

/** Aiken, the plain-text quiz format used by Moodle: options A, B... then "ANSWER: B". */
function parseAiken(input: string, fallbackName: string): ImportResult {
  const questions: Raw[] = [];
  let question: string[] = [];
  let options: Array<[string, string]> = [];
  for (const line of input.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim())) {
    const answer = /^ANSWER:\s*([A-Z])$/i.exec(line);
    const option = /^([A-Z])[.)]\s+(.+)$/.exec(line);
    if (answer) {
      const letter = answer[1].toUpperCase();
      questions.push({
        question: question.join(' '),
        correctAnswer: options.find(([l]) => l === letter)?.[1] ?? '',
        incorrectAnswers: options.filter(([l]) => l !== letter).map(([, t]) => t),
      });
      question = [];
      options = [];
    } else if (option && question.length) options.push([option[1], option[2]]);
    else if (line) question.push(line);
  }
  if (!questions.length) throw new Error('No "ANSWER:" lines found');
  return build([{ name: fallbackName, questions }]);
}

function parseJson(input: string, fallbackName: string): ImportResult {
  const data = JSON.parse(input.replace(/^\uFEFF/, '')) as unknown;
  const items = (Array.isArray(data) ? data : [data]) as Raw[];
  // One pack, or a list of packs.
  if (items.every((p) => Array.isArray(p?.questions))) {
    return build(items.map((p) => ({
      name: text(p.name) || fallbackName,
      questions: p.questions as Raw[],
    })));
  }
  // Open Trivia DB response, or a plain list of questions.
  const results = (data as Raw)?.results;
  const questions = Array.isArray(results) ? (results as Raw[]) : items;
  return build([{ name: fallbackName, questions }]);
}

export async function parsePackFile(fileName: string, bytes: Uint8Array): Promise<ImportResult> {
  if (bytes.length > MAX_FILE_BYTES) throw new Error('File is larger than 5 MB');
  const name = fileName.replace(/\.[^.]+$/, '') || 'Imported pack';
  const extension = fileName.split('.').pop()?.toLowerCase();
  const fromTable = (rows: string[][]) => {
    const result = parseTable(rows, name);
    if (!result) throw new Error('Needs a header row with "question" and "correct" columns');
    return result;
  };

  if (extension === 'xlsx' || extension === 'ods') {
    const sheets = await (extension === 'xlsx' ? readXlsx(bytes) : readOds(bytes));
    // Use the first sheet that has the columns; instruction sheets are skipped.
    return fromTable(sheets.find((rows) => parseTable(rows, name)) ?? []);
  }
  const content = new TextDecoder().decode(bytes);
  if (extension === 'csv') return fromTable(delimitedRows(content));
  if (extension === 'tsv') return fromTable(delimitedRows(content, '\t'));
  if (extension === 'txt') {
    return parseTable(delimitedRows(content, '\t'), name) ?? parseAiken(content, name);
  }
  return parseJson(content, name);
}

function csvCell(value: string): string {
  // Stop spreadsheet apps from running a cell as a formula.
  const safe = /^([=@]|[+-](?!\d))/.test(value) ? `'${value}` : value;
  return /[",;\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function tableRows(packs: CustomPack[]): string[][] {
  const rows = packs.flatMap((p) =>
    p.questions.filter(isQuestionComplete).map((q) => {
      const wrong = q.type === 'boolean' ? [] : q.incorrectAnswers.filter((a) => a.trim());
      return [p.name, q.question, q.correctAnswer, wrong[0] ?? '', wrong[1] ?? '', wrong[2] ?? '', q.difficulty];
    }),
  );
  return [CSV_HEADER, ...rows];
}

export function toCsv(packs: CustomPack[]): string {
  return tableRows(packs).map((r) => r.map(csvCell).join(',')).join('\r\n');
}

/** An Excel workbook. Every cell is stored as text, so nothing runs as a formula. */
export function toXlsx(packs: CustomPack[]): Uint8Array {
  return writeXlsx(tableRows(packs));
}

export const xlsxTemplate = (): Uint8Array => writeXlsx(delimitedRows(CSV_TEMPLATE, ','));
