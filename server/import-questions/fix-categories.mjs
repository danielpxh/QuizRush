/**
 * Fixes questions that are already in the database but sit in the wrong category.
 * The list comes from src/data/questionFixes.json (the same one the app uses).
 *
 *   node import-questions/fix-categories.mjs           only shows what it would change
 *   node import-questions/fix-categories.mjs --apply   makes the changes
 *
 * "hide" questions are deleted, "move" questions get the right category.
 * It runs in one transaction, so it either does everything or nothing.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const apply = process.argv.includes('--apply');
const keyOf = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() || text;

const fixes = JSON.parse(readFileSync(join(here, '../../src/data/questionFixes.json'), 'utf8'));
const hideKeys = new Set(fixes.hide.map((f) => keyOf(f.question)));
const moveTo = new Map(fixes.move.map((f) => [keyOf(f.question), f]));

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
  const { rows } = await client.query('SELECT id, question, category_id FROM questions');
  const toDelete = rows.filter((r) => hideKeys.has(keyOf(r.question)));
  const toMove = rows
    .map((r) => ({ row: r, to: moveTo.get(keyOf(r.question)) }))
    .filter((m) => m.to && m.to.categoryId !== m.row.category_id);

  const perCategory = await client.query(
    'SELECT category_name AS name, COUNT(*)::int AS n FROM questions GROUP BY category_name ORDER BY n DESC',
  );
  console.log('Questions per category right now:');
  for (const c of perCategory.rows) console.log(`  ${String(c.n).padStart(5)}  ${c.name}`);
  console.log(`Total: ${rows.length}\n`);
  console.log(`To delete (not maths, wrong answer or about people): ${toDelete.length}`);
  console.log(`To move to the right category: ${toMove.length}`);
  for (const r of toDelete) console.log(`  delete: ${r.question.slice(0, 80)}`);
  for (const m of toMove) console.log(`  move to ${m.to.categoryName}: ${m.row.question.slice(0, 70)}`);

  if (!apply) {
    console.log('\nNothing changed. Run again with --apply to make these changes.');
  } else {
    await client.query('BEGIN');
    if (toDelete.length) {
      await client.query('DELETE FROM questions WHERE id = ANY($1::uuid[])', [toDelete.map((r) => r.id)]);
    }
    for (const m of toMove) {
      await client.query(
        'UPDATE questions SET category_id = $1, category_name = $2 WHERE id = $3',
        [m.to.categoryId, m.to.categoryName, m.row.id],
      );
    }
    await client.query('COMMIT');
    console.log(`\nDone: deleted ${toDelete.length}, moved ${toMove.length}.`);
  }
} catch (err) {
  await client.query('ROLLBACK').catch(() => undefined);
  throw err;
} finally {
  await client.end();
}
