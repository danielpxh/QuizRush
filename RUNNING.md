# Running QuizRush end-to-end

The app has two parts: the **Ionic client** (repo root) and the **NestJS API**
(`server/`). The client works fully offline on its own; the API adds accounts
and the global leaderboard. The only thing you must provide is a **PostgreSQL
database** — pick one of the two paths below.

The env files are already created for you:

- `.env` (client) → `VITE_API_BASE_URL=http://localhost:3000/api`
- `server/.env` (API) → local Postgres defaults, with a commented `DATABASE_URL`
  for the cloud path.

Both are gitignored.

---

## Path A — Cloud Postgres (Neon, no install)

1. Go to https://neon.tech and sign up (free; GitHub or email).
2. Create a project. On the dashboard, copy the **connection string**. It looks
   like:
   ```
   postgres://alex:AbC123@ep-cool-name-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
3. Open `server/.env` and paste it as `DATABASE_URL` (uncomment the line):
   ```
   DATABASE_URL=postgres://...your string...?sslmode=require
   ```
   (SSL is handled automatically when `DATABASE_URL` is set.)
4. Start the API, then the client (two terminals):
   ```bash
   cd server && npm run start:dev
   # in another terminal, from the repo root:
   npm run dev
   ```

That's it. The API creates its tables on first boot (`DB_SYNCHRONIZE=true`).

---

## Path B — Local Postgres (Docker)

Requires Docker Desktop (https://www.docker.com/products/docker-desktop/).

```bash
cd server
docker compose up -d        # starts Postgres on localhost:5432
npm run start:dev           # API on http://localhost:3000/api
# in another terminal, from the repo root:
npm run dev                 # client on http://localhost:5173
```

To run the API in a container too (instead of `npm run start:dev`):

```bash
cd server
docker compose --profile full up -d --build
```

Stop everything: `docker compose down` (add `-v` to also wipe the DB volume).

---

## Verify it's live

- API health: open http://localhost:3000/api/health → `{"status":"ok",...}`
- In the client: go to **Settings → Account**, create an account, play a quiz,
  then open the **Ranks** tab — your score should appear on the leaderboard.

## Turning online features off

Delete or blank `VITE_API_BASE_URL` in `.env` and restart the client. The app
returns to fully-local mode (no account, no leaderboard).

## Production notes

- Set a strong `JWT_SECRET` and `DB_SYNCHRONIZE=false` (use TypeORM migrations).
- The API is stateless (JWT), so scale it horizontally behind a load balancer;
  point every instance at the same Postgres with connection pooling.
