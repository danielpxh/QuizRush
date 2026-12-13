# QuizRush API

The backend for QuizRush — user accounts, score submission, global leaderboard, question database, and shareable result snapshots. Built with NestJS + TypeORM + PostgreSQL.

---

## Setup

```bash
cd server
npm install
cp .env.example .env     # fill in DATABASE_URL and JWT_SECRET
```

Start a local Postgres if needed:
```bash
docker compose up -d
```

Or point `DATABASE_URL` in `.env` at any Postgres instance (e.g. Neon).

---

## Running

```bash
npm run start:dev        # watch mode — http://localhost:3000/api
npm run build            # production build
node dist/main.js        # run the built server
```

With `DB_SYNCHRONIZE=true` (local default) TypeORM creates tables automatically on first boot. Set it to `false` in production and use migrations.

---

## Migrations

```bash
npm run migration:run      # apply pending migrations
npm run migration:revert   # roll back last migration
```

Migrations live in `src/database/migrations/`. Always use migrations in production — never `DB_SYNCHRONIZE=true`.

---

## Seeding questions

```bash
# Pull questions from OpenTDB into the DB (~15 min, rate-limit safe)
npm run seed:questions

# Insert extra hand-authored questions instantly
psql "$DATABASE_URL" -f scripts/extra-questions.sql
```

The seed script is idempotent — safe to re-run.

---

## Tests

```bash
npm test          # unit tests
npm run test:e2e  # HTTP integration tests (no real DB needed — mocked)
```

---

## API reference

Base path: `/api`

### Auth

| Method | Path | Auth | Body | Description |
|---|---|---|---|---|
| POST | `/auth/register` | — | `{ email, displayName, password }` | Create account, returns JWT |
| POST | `/auth/login` | — | `{ email, password }` | Sign in, returns JWT |
| GET | `/auth/me` | JWT | — | Current user |
| PATCH | `/auth/me` | JWT | `{ displayName?, email?, currentPassword?, newPassword? }` | Update profile |

### Scores

| Method | Path | Auth | Body / Query | Description |
|---|---|---|---|---|
| POST | `/scores` | JWT | `{ score, correctCount, total, ... }` | Submit a finished quiz |
| GET | `/scores/me` | JWT | — | Current user's recent scores |
| POST | `/scores/share` | — | `{ score, correctCount, ... , displayName? }` | Save a public result snapshot |
| GET | `/scores/share/:id` | — | — | Fetch a public snapshot by UUID |

### Leaderboard

| Method | Path | Auth | Query | Description |
|---|---|---|---|---|
| GET | `/leaderboard` | — | `?period=all` or `?period=weekly` | Top players by best score |

### Questions

| Method | Path | Auth | Query | Description |
|---|---|---|---|---|
| GET | `/questions` | — | `?amount&categoryId&difficulty&type` | Serve questions from server-side pool |

### Health

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness check — returns `{ status: "ok" }` |

Auth uses JWT bearer tokens: `Authorization: Bearer <accessToken>`.

---

## Background jobs

The server runs a scheduled cron job via `@nestjs/schedule`:

**Question pool refill** (`*/10 * * * *` — every 10 minutes)
Keeps 200 questions per slot in memory so user requests are served from RAM rather than triggering DB queries. On startup the pool is pre-warmed for the most common filter combinations. If the pool drops below 50 questions for a slot, an immediate background refill kicks off. Cold misses fall through to a direct DB query so users are never blocked.

---

## Project structure

```
src/
  auth/         Register, login, JWT strategy + guard, profile update
  users/        User entity + service
  scores/       Score entity, submission, shared result snapshots
  leaderboard/  Aggregated global / weekly rankings
  questions/    Question entity, service, controller, pool cron service
  health/       Health check endpoint
  config/       Typed env configuration
  database/     TypeORM wiring + migrations

scripts/
  seed-questions.ts     Pull questions from OpenTDB into the DB
  extra-questions.sql   186 hand-authored questions (10 categories)
  mark-initial-migration.mjs  One-off helper for existing DBs
```

---

## Deployment

Deployed to Railway. See [../DEPLOY.md](../DEPLOY.md) for the full guide.

The `/api/health` endpoint is used both by Railway's health check and by the Vercel ping cron (`api/ping.ts`) that keeps the service awake on the free tier.
