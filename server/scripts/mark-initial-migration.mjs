/**
 * One-off helper: marks the InitialSchema migration as already executed
 * in the migrations table so TypeORM doesn't try to re-create tables that
 * already exist in the database (created via DB_SYNCHRONIZE=true).
 */
import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';

loadEnv();

const ds = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  entities: [],
  migrations: [],
  synchronize: false,
});

await ds.initialize();

// TypeORM's migrations table uses this exact DDL.
await ds.query(`
  CREATE TABLE IF NOT EXISTS "migrations" (
    "id" SERIAL PRIMARY KEY,
    "timestamp" bigint NOT NULL,
    "name" varchar NOT NULL
  )
`);

const existing = await ds.query(
  `SELECT id FROM migrations WHERE name = 'InitialSchema1733900000000'`
);

if (existing.length > 0) {
  console.log('InitialSchema1733900000000 already marked — nothing to do.');
} else {
  await ds.query(
    `INSERT INTO migrations (timestamp, name) VALUES (1733900000000, 'InitialSchema1733900000000')`
  );
  console.log('Marked InitialSchema1733900000000 as executed.');
}

await ds.destroy();
