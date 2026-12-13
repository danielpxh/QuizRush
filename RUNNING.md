# Running QuizRush locally

The app has two parts: the **Ionic client** (repo root) and the **NestJS API** (`server/`). The client works fully offline on its own — the API adds accounts, the global leaderboard, and the question database. You only need a database for the API.

---

## Quickstart (cloud database, no install)

The easiest path: use Neon (free, no install) so you don't need Postgres running locally.

1. Sign up at [neon.tech](https://neon.tech) and create a project.
2. Copy the connection string — it looks like:
   ```
   postgresql://user:pass@ep-something.neon.tech/neondb?sslmode=require
   ```
3. Open `server/.env` and set `DATABASE_URL` to that string.
4. Start the API, then the client (two terminals):
   ```bash
   # Terminal 1
   cd server
   npm install
   npm run start:dev    # http://localhost:3000/api

   # Terminal 2 (project root)
   npm install
   npm run dev          # http://localhost:5173
   ```

The API creates its schema on first boot (`DB_SYNCHRONIZE=true` is the local default).

---

## Alternative: local Postgres via Docker

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
cd server
docker compose up -d        # starts Postgres on localhost:5432
npm run start:dev           # API on http://localhost:3000/api

# In another terminal (project root)
npm run dev                 # client on http://localhost:5173
```

To run the API in a container too:
```bash
cd server
docker compose --profile full up -d --build
```

Stop everything: `docker compose down` (add `-v` to wipe the DB volume).

---

## Verify it works

- API health check: open [http://localhost:3000/api/health](http://localhost:3000/api/health) — should return `{"status":"ok"}`
- In the client: go to **Settings → Account**, create an account, play a quiz, then open **Ranks** — your score should appear on the leaderboard.

---

## Env files

Both are pre-created and gitignored:

- `.env` (client) — `VITE_API_BASE_URL=http://localhost:3000/api`
- `server/.env` (API) — local Postgres defaults + a commented `DATABASE_URL` line for the cloud path

Delete or blank `VITE_API_BASE_URL` in `.env` and restart the client to switch back to fully-local mode (no account, no leaderboard, offline question bank only).

---

## Seeding the question database

The question pool is seeded from [Open Trivia DB](https://opentdb.com). Run this once after setting up the database:

```bash
cd server

# Pulls ~3000+ questions from OpenTDB (takes ~15 min — respects rate limits)
npm run seed:questions

# Instantly inserts 186 hand-authored questions across 10 extra categories
psql "$DATABASE_URL" -f scripts/extra-questions.sql
```

The seed script is idempotent — re-running it skips categories that already have enough questions in the DB.

The backend also runs a background cron every 10 minutes that keeps a server-side question pool warm in memory, so questions are served from RAM rather than hitting the DB on every request.

---

## Running migrations (production)

For production, `DB_SYNCHRONIZE` is `false`. Apply schema changes with:

```bash
cd server
npm run migration:run
```

---

## Notes

- The API is stateless (JWT). You can run multiple instances pointing at the same Postgres if needed.
- Use `DB_SYNCHRONIZE=true` locally only — it can silently drop columns in production.
- Set a strong `JWT_SECRET` before exposing the API to the internet.
