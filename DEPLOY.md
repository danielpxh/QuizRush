# Deploying QuizRush

```
Frontend  →  Vercel    (auto-deploy on push, hosts OG + ping functions)
Backend   →  Railway   (always-on NestJS API)
Database  →  Neon      (serverless Postgres)
Mobile    →  Xcode / Android Studio via Capacitor
```

---

## Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import this repo.
2. Vercel reads `vercel.json` automatically (Vite build, `dist` output, SPA rewrite, cron config).
3. Add environment variables:

   | Variable | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://your-api.up.railway.app/api` |
   | `VITE_APP_URL` | `https://your-app.vercel.app` |

4. Deploy. Every push to `main` redeploys automatically.

**Vercel also hosts two serverless functions:**
- `api/share/[id].ts` — renders an Open Graph HTML page for shareable result URLs (`/share/<uuid>`). Social platforms (Discord, iMessage, Twitter) read the OG tags for rich link previews.
- `api/ping.ts` — a cron that runs every 5 minutes and pings the Railway backend health endpoint to prevent free-tier sleep.

---

## Backend → Railway (recommended)

Railway's free tier keeps services running without a sleep timeout, unlike Render's 15-minute idle suspension.

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
2. Select this repo. Set the root directory to **`server`**.
3. Railway reads `server/railway.json` for the start command and health check path automatically.
4. Add environment variables:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Your Neon connection string (pooled endpoint) |
   | `JWT_SECRET` | Long random string — `openssl rand -base64 48` |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CORS_ORIGINS` | `https://your-app.vercel.app` |
   | `DB_SYNCHRONIZE` | `false` |
   | `NODE_VERSION` | `22` |

5. Deploy. Copy the generated URL and set it as `VITE_API_BASE_URL` in Vercel (step above), then redeploy the frontend.

**Run migrations before first use:**
```bash
cd server
DATABASE_URL="<your prod url>" npm run migration:run
```

### Keeping Railway awake (free tier)

Railway's free tier sleeps after 5–10 minutes of inactivity. The Vercel cron at `api/ping.ts` hits `/api/health` every 5 minutes to prevent this, which also keeps the NestJS background cron (question pool refill) running on schedule.

**If Vercel crons hit their limit**, set up [cron-job.org](https://cron-job.org) as a backup:
1. Sign up at cron-job.org (free, no credit card)
2. Create a new cron job:
   - **URL:** `https://your-api.up.railway.app/api/health`
   - **Schedule:** every 5 minutes
3. Save — done. You can run both simultaneously without any issues.

---

## Backend → Render (alternative)

Render's free tier suspends after 15 minutes of idle. First request after cold start takes 30–60 seconds.

1. [render.com](https://render.com) → **New → Blueprint** → pick this repo.
2. Render reads `server/render.yaml` automatically.
3. Same environment variables as Railway above.

---

## Database → Neon

1. Create a project at [neon.tech](https://neon.tech).
2. Copy the **pooled** connection string.
3. Set it as `DATABASE_URL` in Railway (and locally in `server/.env`).
4. Run migrations:
   ```bash
   cd server && npm run migration:run
   ```

Migrations live in `server/src/database/migrations/`. Never use `DB_SYNCHRONIZE=true` in production.

### Seeding questions

After running migrations, populate the question bank:

```bash
cd server

# Pull questions from OpenTDB (takes ~15 min, respects rate limits)
npm run seed:questions

# Insert hand-authored questions instantly
psql "$DATABASE_URL" -f scripts/extra-questions.sql
```

The seed script is idempotent — re-running it skips categories that already have enough questions.

---

## Mobile → iOS

Requires a Mac with Xcode installed.

```bash
# Build with production API URL
VITE_API_BASE_URL=https://your-api.up.railway.app/api npm run build
npx cap sync ios
npx cap open ios
```

In Xcode:
- Select your device in the top bar.
- **Signing & Capabilities** → set your Team to your Apple ID.
- Change Bundle ID to something unique (`com.yourname.quizrush`).
- Hit **▶ Run** to install on your device.

For App Store: **Product → Archive** → distribute via App Store Connect. Requires a paid Apple Developer account ($99/year).

---

## Mobile → Android

```bash
npm run build
npx cap sync android
npx cap open android
```

Build → Generate Signed Bundle/APK → upload to Google Play Console. One-time $25 registration.

---

## Security checklist

- [ ] Rotate the Neon password if it was ever shared — reset in the Neon dashboard.
- [ ] `JWT_SECRET` is long and random, not the dev default.
- [ ] `DB_SYNCHRONIZE=false` in production. Use migrations.
- [ ] `CORS_ORIGINS` lists only your actual frontend domain(s).
- [ ] `.env` files are gitignored — set secrets in the host dashboard only.
