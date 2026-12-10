# QuizRush API

The backend service for QuizRush: user accounts, score submission, and global /
weekly leaderboards. Built with **NestJS 11 + TypeORM + PostgreSQL** (TypeScript
end-to-end, matching the Ionic client).

## Prerequisites

- Node 18+
- PostgreSQL 14+ (or Docker)

## Setup

```bash
cd server
npm install
cp .env.example .env     # then edit secrets
```

Start a local Postgres (if you have Docker):

```bash
docker compose up -d
```

Otherwise point the `DB_*` / `DATABASE_URL` values in `.env` at any Postgres
instance.

## Run

```bash
npm run start:dev        # watch mode, http://localhost:3000/api
npm run build            # production build
npm run start:prod       # run the built server
```

With `DB_SYNCHRONIZE=true` (the dev default) TypeORM creates the tables
automatically on first boot. Set it to `false` in production and use migrations.

## Test

```bash
npm test                 # unit specs (*.spec.ts)
npm run test:e2e         # HTTP/e2e specs (*.e2e-spec.ts)
```

Tests mock the data layer, so they run without a database.

## API

Base path: `/api`

| Method | Path                       | Auth | Body / Query                              | Description                         |
| ------ | -------------------------- | ---- | ----------------------------------------- | ----------------------------------- |
| GET    | `/health`                  | —    | —                                         | Liveness check                      |
| POST   | `/auth/register`           | —    | `{ email, displayName, password }`        | Create an account, returns a token  |
| POST   | `/auth/login`              | —    | `{ email, password }`                     | Log in, returns a token             |
| GET    | `/auth/me`                 | JWT  | —                                         | Current user                        |
| POST   | `/scores`                  | JWT  | `{ score, correctCount, total, ... }`     | Submit a finished quiz              |
| GET    | `/scores/me`               | JWT  | —                                         | Current user's recent scores        |
| GET    | `/leaderboard`             | —    | `?period=all` \| `?period=weekly`         | Top players by best score           |

Auth uses a JWT bearer token: `Authorization: Bearer <accessToken>`.

## Structure

```
src/
  auth/         register/login, JWT strategy + guard, current-user decorator
  users/        User entity + service
  scores/       Score entity, submission + history
  leaderboard/  aggregated global / weekly rankings
  health/       healthcheck
  config/       typed env configuration
  database/     TypeORM (Postgres) wiring
```

## Scaling notes

- Leaderboard reads are a single grouped aggregate query; add a materialized
  view or cached ranking table when traffic grows.
- Set `DB_SYNCHRONIZE=false` and adopt TypeORM migrations before production.
- The API is stateless (JWT), so it scales horizontally behind a load balancer;
  point every instance at the same Postgres (with connection pooling, e.g.
  PgBouncer).
