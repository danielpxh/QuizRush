/**
 * seed-questions.ts
 *
 * One-off script to populate the `questions` table from Open Trivia DB.
 * Run:
 *   npx ts-node --esm scripts/seed-questions.ts
 *   # or via npm script: npm run seed:questions
 *
 * Questions are sourced from https://opentdb.com under CC BY-SA 4.0.
 * They are stored locally so the app never calls OpenTDB at runtime.
 *
 * The script respects OpenTDB's 1-request-per-5s-per-IP limit by enforcing
 * a 5.5-second gap between every API call. It is idempotent: re-running it
 * skips categories that already have enough questions in the DB.
 */

import { config as loadEnv } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { DataSource } from 'typeorm';
import { Question } from '../src/questions/question.entity.js';

// Resolve .env relative to this script file, not cwd
const __dirname = dirname(fileURLToPath(import.meta.url));
loadEnv({ path: resolve(__dirname, '../.env') });

// ---------------------------------------------------------------------------
// DB setup — only the Question entity is needed for seeding
// ---------------------------------------------------------------------------

const url = process.env.DATABASE_URL;

const ds = new DataSource({
  type: 'postgres',
  ...(url
    ? { url }
    : {
        host: process.env.DB_HOST ?? 'localhost',
        port: parseInt(process.env.DB_PORT ?? '5432', 10),
        username: process.env.DB_USERNAME ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'postgres',
        database: process.env.DB_NAME ?? 'quizrush',
      }),
  ...(url || process.env.DB_SSL === 'true'
    ? { ssl: { rejectUnauthorized: false } }
    : {}),
  entities: [Question],
  synchronize: false,
});

// ---------------------------------------------------------------------------
// OpenTDB types
// ---------------------------------------------------------------------------

interface RawQuestion {
  category: string;
  type: 'multiple' | 'boolean';
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
}

interface ApiResponse {
  response_code: number;
  results: RawQuestion[];
}

interface CategoryListResponse {
  trivia_categories: { id: number; name: string }[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const BATCH = 50; // max allowed by OpenTDB
const RATE_LIMIT_GAP_MS = 5500; // > 5s as required

let lastRequestAt = 0;

async function throttledFetch<T>(url: string): Promise<T> {
  const now = Date.now();
  const wait = RATE_LIMIT_GAP_MS - (now - lastRequestAt);
  if (wait > 0) {
    process.stdout.write(`  waiting ${(wait / 1000).toFixed(1)}s for rate limit…`);
    await new Promise((r) => setTimeout(r, wait));
    process.stdout.write(' ok\n');
  }
  lastRequestAt = Date.now();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json() as Promise<T>;
}

function decodeHtml(input: string): string {
  // Node doesn't have DOMParser; handle the most common HTML entities manually.
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&ldquo;/g, '\u201C')
    .replace(/&rdquo;/g, '\u201D')
    .replace(/&lsquo;/g, '\u2018')
    .replace(/&rsquo;/g, '\u2019')
    .replace(/&ndash;/g, '\u2013')
    .replace(/&mdash;/g, '\u2014')
    .replace(/&hellip;/g, '\u2026')
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(parseInt(code, 10)),
    );
}

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------

/** How many questions to target per category × difficulty combination. */
const TARGET_PER_SLICE = 50;

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

async function seedCategory(
  repo: ReturnType<typeof ds.getRepository<Question>>,
  categoryId: number,
  categoryName: string,
): Promise<void> {
  for (const difficulty of DIFFICULTIES) {
    // Count how many we already have.
    const existing = await repo.count({
      where: { categoryId, difficulty },
    });

    if (existing >= TARGET_PER_SLICE) {
      console.log(
        `  skip ${categoryName} / ${difficulty} (${existing} already in DB)`,
      );
      continue;
    }

    const need = TARGET_PER_SLICE - existing;
    const toFetch = Math.min(need, BATCH);

    console.log(
      `  fetch ${categoryName} / ${difficulty}: need ${need}, fetching ${toFetch}…`,
    );

    const params = new URLSearchParams({
      amount: String(toFetch),
      category: String(categoryId),
      difficulty,
      type: 'multiple',
    });

    let data: ApiResponse;
    try {
      data = await throttledFetch<ApiResponse>(
        `https://opentdb.com/api.php?${params.toString()}`,
      );
    } catch (err) {
      console.warn(`  ⚠ fetch failed: ${String(err)}`);
      continue;
    }

    if (data.response_code === 1) {
      console.log(`  no results for ${categoryName} / ${difficulty} multiple`);
    } else if (data.response_code !== 0) {
      console.warn(`  ⚠ response_code ${data.response_code}, skipping`);
      continue;
    }

    if (data.results?.length) {
      const entities = data.results.map((r) =>
        repo.create({
          categoryId,
          categoryName: decodeHtml(r.category),
          type: r.type,
          difficulty: r.difficulty,
          question: decodeHtml(r.question),
          correctAnswer: decodeHtml(r.correct_answer),
          incorrectAnswers: JSON.stringify(r.incorrect_answers.map(decodeHtml)),
        }),
      );
      await repo.save(entities);
      console.log(`  ✓ inserted ${entities.length} questions`);
    }

    // Also fetch boolean questions for this category/difficulty.
    const boolParams = new URLSearchParams({
      amount: '10',
      category: String(categoryId),
      difficulty,
      type: 'boolean',
    });

    let boolData: ApiResponse;
    try {
      boolData = await throttledFetch<ApiResponse>(
        `https://opentdb.com/api.php?${boolParams.toString()}`,
      );
    } catch (err) {
      console.warn(`  ⚠ boolean fetch failed: ${String(err)}`);
      continue;
    }

    if (boolData.response_code === 0 && boolData.results?.length) {
      const boolEntities = boolData.results.map((r) =>
        repo.create({
          categoryId,
          categoryName: decodeHtml(r.category),
          type: r.type,
          difficulty: r.difficulty,
          question: decodeHtml(r.question),
          correctAnswer: decodeHtml(r.correct_answer),
          incorrectAnswers: JSON.stringify(r.incorrect_answers.map(decodeHtml)),
        }),
      );
      await repo.save(boolEntities);
      console.log(`  ✓ inserted ${boolEntities.length} boolean questions`);
    }
  }
}

async function main() {
  console.log('Connecting to database…');
  await ds.initialize();
  console.log('Connected.\n');

  const repo = ds.getRepository(Question);

  // Fetch the category list (counts as one rate-limited request).
  console.log('Fetching category list from OpenTDB…');
  const catList = await throttledFetch<CategoryListResponse>(
    'https://opentdb.com/api_category.php',
  );
  const categories = catList.trivia_categories;
  console.log(`Found ${categories.length} categories.\n`);

  for (const cat of categories) {
    console.log(`\nCategory ${cat.id}: ${cat.name}`);
    await seedCategory(repo, cat.id, cat.name);
  }

  const total = await repo.count();
  console.log(`\nDone. Total questions in DB: ${total}`);
  await ds.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
