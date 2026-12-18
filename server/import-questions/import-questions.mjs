/**
 * Builds a large question bank, saves an offline copy for the app and, only
 * when asked, loads new questions into the database.
 *
 *   node import-questions/import-questions.mjs                    download + offline file
 *   node import-questions/import-questions.mjs --write-db         also insert into DATABASE_URL
 *   node import-questions/import-questions.mjs --opentriviaqa DIR also read a local clone of
 *       https://github.com/uberspot/OpenTriviaQA (unchecked quality, no difficulty)
 *   node import-questions/import-questions.mjs --refresh          download everything again
 *
 * Sources: Open Trivia DB and OpenTriviaQA, both CC BY-SA 4.0 (credit them in the app).
 * Safe to stop and re-run: finished categories are cached, and questions already
 * in the database are skipped. Nothing is ever updated or deleted.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => (flag(name) ? args[args.indexOf(name) + 1] : undefined);

const API = process.env.OPENTDB_URL ?? 'https://opentdb.com';
const GAP_MS = Number(process.env.OPENTDB_GAP_MS ?? 5500); // OpenTDB allows 1 request per 5s
const CACHE = process.env.BANK_FILE ?? join(here, 'question-bank.json');
const OFFLINE = process.env.OFFLINE_FILE ?? join(here, '../../src/data/offlineQuestions.json');
const OFFLINE_PER_SLICE = 20; // per category and difficulty

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;

async function api(path) {
  for (let attempt = 1; ; attempt++) {
    await sleep(Math.max(0, GAP_MS - (Date.now() - last)));
    last = Date.now();
    try {
      const res = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(20_000) });
      if (res.status !== 429) {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.response_code !== 5) return data;
      }
      throw new Error('rate limited');
    } catch (err) {
      if (attempt >= 5) throw new Error(`Gave up on ${path}: ${err.message}`);
      await sleep(GAP_MS * attempt);
    }
  }
}

/** Every question in one category. A session token stops OpenTDB repeating any. */
async function downloadCategory(id, token) {
  const out = [];
  let amount = 50;
  for (;;) {
    const data = await api(
      `api.php?amount=${amount}&category=${id}&encode=url3986&token=${token}`,
    );
    if (data.response_code === 0) {
      for (const r of data.results) {
        out.push({
          categoryId: id,
          categoryName: decodeURIComponent(r.category),
          type: decodeURIComponent(r.type),
          difficulty: decodeURIComponent(r.difficulty),
          question: decodeURIComponent(r.question),
          correctAnswer: decodeURIComponent(r.correct_answer),
          incorrectAnswers: r.incorrect_answers.map((a) => decodeURIComponent(a)),
        });
      }
    } else if (data.response_code === 1 || data.response_code === 4) {
      // Fewer than `amount` left: ask for less until even 1 is refused.
      if (amount === 1) return out;
      amount = Math.floor(amount / 2);
    } else {
      throw new Error(`OpenTDB response_code ${data.response_code}`);
    }
  }
}

const save = (file, value) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value));
};

async function downloadOpenTDB() {
  const cache =
    existsSync(CACHE) && !flag('--refresh') ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
  const { trivia_categories: categories } = await api('api_category.php');
  let token;
  for (const { id, name } of categories) {
    if (cache[id]) continue;
    token ??= (await api('api_token.php?command=request')).token;
    cache[id] = await downloadCategory(id, token);
    save(CACHE, cache);
    console.log(`  ${name}: ${cache[id].length}`);
  }
  return Object.values(cache).flat();
}

// Only OpenTriviaQA files that map cleanly onto one category. Mixed files such
// as science-technology are left out so questions don't land in the wrong one.
const OTQA_FILES = {
  general: [9, 'General Knowledge'],
  movies: [11, 'Entertainment: Film'],
  music: [12, 'Entertainment: Music'],
  'video-games': [15, 'Entertainment: Video Games'],
  sports: [21, 'Sports'],
  geography: [22, 'Geography'],
  history: [23, 'History'],
  animals: [27, 'Animals'],
};

function readOpenTriviaQA(dir) {
  const out = [];
  for (const [file, [categoryId, categoryName]] of Object.entries(OTQA_FILES)) {
    const text = readFileSync(join(dir, 'categories', file), 'utf8').replace(/\r/g, '');
    for (const block of text.split(/^#Q /m).slice(1)) {
      const lines = block.trim().split('\n');
      const answerAt = lines.findIndex((l) => l.startsWith('^ '));
      if (answerAt < 1) continue;
      const question = lines.slice(0, answerAt).join(' ').trim();
      const correctAnswer = lines[answerAt].slice(2).trim();
      const options = lines
        .slice(answerAt + 1)
        .map((l) => l.match(/^[A-Z] (.+)$/)?.[1].trim())
        .filter(Boolean);
      const boolean = options.length === 2 && options.includes('True') && options.includes('False');
      // Keep only well-formed questions with 4 options (or True/False).
      if (!options.includes(correctAnswer) || new Set(options).size !== options.length) continue;
      if (!boolean && options.length !== 4) continue;
      if (question.includes('�') || options.join('').includes('�')) continue;
      out.push({
        categoryId,
        categoryName,
        type: boolean ? 'boolean' : 'multiple',
        difficulty: 'medium', // the source has no difficulty levels
        question,
        correctAnswer,
        incorrectAnswers: options.filter((o) => o !== correctAnswer),
      });
    }
  }
  return out;
}

const keyOf = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() || text;

// Questions known to sit in the wrong category (shared with the app, which hides
// them too). Edit src/data/questionFixes.json to add more.
const fixes = JSON.parse(
  readFileSync(join(here, '../../src/data/questionFixes.json'), 'utf8'),
);
const hideKeys = new Set(fixes.hide.map((f) => keyOf(f.question)));
const moveTo = new Map(fixes.move.map((f) => [keyOf(f.question), f]));

/** Drop the questions marked as misfiled and re-label the ones that only need moving. */
function applyFixes(questions) {
  return questions
    .filter((q) => !hideKeys.has(keyOf(q.question)))
    .map((q) => {
      const to = moveTo.get(keyOf(q.question));
      return to ? { ...q, categoryId: to.categoryId, categoryName: to.categoryName } : q;
    });
}

function dedupe(questions) {
  const seen = new Map();
  for (const q of questions) if (!seen.has(keyOf(q.question))) seen.set(keyOf(q.question), q);
  return [...seen.values()];
}

/** A small, evenly spread subset bundled into the app for offline play. */
function offlineSubset(questions) {
  const counts = new Map();
  return questions
    .map((q) => [Math.random(), q])
    .sort((a, b) => a[0] - b[0])
    .map(([, q]) => q)
    .filter((q) => {
      const slice = `${q.categoryId}|${q.difficulty}`;
      counts.set(slice, (counts.get(slice) ?? 0) + 1);
      return counts.get(slice) <= OFFLINE_PER_SLICE;
    })
    .map((q) => ({
      category: q.categoryName,
      type: q.type,
      difficulty: q.difficulty,
      question: q.question,
      correct_answer: q.correctAnswer,
      incorrect_answers: q.incorrectAnswers,
    }));
}

async function writeDb(questions) {
  const envFile = join(here, '../.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const { default: pg } = await import('pg');
  const url = process.env.DATABASE_URL;
  const client = new pg.Client(
    url
      ? {
          connectionString: url,
          ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
        }
      : {
          host: process.env.DB_HOST ?? 'localhost',
          port: Number(process.env.DB_PORT ?? 5432),
          user: process.env.DB_USERNAME ?? 'postgres',
          password: process.env.DB_PASSWORD ?? 'postgres',
          database: process.env.DB_NAME ?? 'quizrush',
        },
  );
  await client.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT question FROM questions');
    const have = new Set(rows.map((r) => keyOf(r.question)));
    const fresh = questions.filter((q) => !have.has(keyOf(q.question)));
    for (let i = 0; i < fresh.length; i += 500) {
      const values = [];
      const tuples = fresh.slice(i, i + 500).map((q) => {
        const n = values.length;
        values.push(
          q.categoryId, q.categoryName, q.type, q.difficulty,
          q.question, q.correctAnswer, JSON.stringify(q.incorrectAnswers),
        );
        return `(${[1, 2, 3, 4, 5, 6, 7].map((k) => `$${n + k}`).join(',')})`;
      });
      await client.query(
        `INSERT INTO questions (category_id, category_name, type, difficulty, question,
           correct_answer, incorrect_answers) VALUES ${tuples.join(',')}`,
        values,
      );
    }
    await client.query('COMMIT');
    console.log(`Database: added ${fresh.length}, already had ${questions.length - fresh.length}.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

console.log('Downloading from Open Trivia DB (about 25 minutes the first time)...');
let questions = await downloadOpenTDB();
const extraDir = option('--opentriviaqa');
if (extraDir) questions = questions.concat(readOpenTriviaQA(resolve(extraDir)));
const before = questions.length;
questions = applyFixes(dedupe(questions));
console.log(`Question bank: ${questions.length} (${before - questions.length} duplicates or misfiled left out)`);

const offline = offlineSubset(questions);
save(OFFLINE, offline);
console.log(`Offline file for the app: ${offline.length}`);

if (flag('--write-db')) await writeDb(questions);
else console.log('Database not touched. Add --write-db to load these into it.');
