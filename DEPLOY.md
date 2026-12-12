# Deploying QuizRush

```
Frontend  →  Vercel          (auto-deploy on push)
Backend   →  Railway         (stays running, no sleep)
Database  →  Neon            (already configured)
Mobile    →  Xcode / Android Studio via Capacitor
```

---

## Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import this repo.
2. Vercel reads `vercel.json` automatically (Vite build, `dist` output, SPA rewrite).
3. Add environment variables:
   - `VITE_API_BASE_URL` = `https://your-api.up.railway.app/api`
   - `VITE_APP_URL` = `https://your-app.vercel.app` (used in share links)
4. Deploy.

Redeployment is automatic on every push to `main`.

---

## Backend → Railway (recommended)

Railway keeps services running even on the free tier — no 15-minute sleep like Render's free plan.

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
2. Select this repo. When prompted for the root directory, set it to **`server`**.
3. Railway reads `server/railway.json` for the start command and health check path.
4. Add these environment variables in the Railway dashboard:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Your Neon connection string |
   | `JWT_SECRET` | Long random string (`openssl rand -base64 48`) |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CORS_ORIGINS` | Your Vercel URL, e.g. `https://quizrushfast.vercel.app` |
   | `DB_SYNCHRONIZE` | `false` |
   | `NODE_VERSION` | `22` |

5. Railway deploys automatically. Copy the generated URL (e.g. `https://quizrush-api.up.railway.app`) and put `<url>/api` into Vercel's `VITE_API_BASE_URL`, then redeploy the frontend.

**Run migrations before first use** (or set `DB_SYNCHRONIZE=true` temporarily, then flip it back):
```bash
cd server
DATABASE_URL="<your prod url>" npm run migration:run
```

---

## Backend → Render (alternative)

Render's free tier suspends the service after 15 minutes of no traffic. The first request after a cold start takes 30–60 seconds. Fine for demos, not great for real users.

1. [render.com](https://render.com) → **New → Blueprint** → pick this repo.
2. Render reads `server/render.yaml` (root dir `server`, build/start commands, health check).
3. Set the same environment variables as listed for Railway above.

---

## Database → Neon

Neon is a serverless Postgres with a generous free tier. If you're setting up fresh:

1. Create a project at [neon.tech](https://neon.tech).
2. Copy the connection string (use the **pooled** endpoint for production).
3. Set it as `DATABASE_URL` in your backend host's environment variables.
4. Run `npm run migration:run` from `server/` to create the schema.

Schema migrations live in `server/src/database/migrations/`. Never use `DB_SYNCHRONIZE=true` in production — it can silently drop columns.

---

## Mobile → iOS

Requires a Mac with Xcode installed.

```bash
# From the project root (not server/)
npm run build
npx cap sync ios
npx cap open ios
```

In Xcode:
- Select your device in the top bar.
- **Signing & Capabilities** → set your Team to your Apple ID.
- Change the Bundle ID to something unique (`com.yourname.quizrush`).
- Hit **▶ Run** to install on your device.

For App Store distribution: **Product → Archive**, then distribute via App Store Connect. Requires a paid Apple Developer account ($99/year).

Build the web bundle with the production API URL:
```bash
VITE_API_BASE_URL=https://your-api.up.railway.app/api npm run build
npx cap sync ios
```

## Mobile → Android

```bash
npm run build
npx cap sync android
npx cap open android
```

Build → Generate Signed Bundle/APK in Android Studio. Upload to Google Play Console. Requires a one-time $25 registration.

---

## Security checklist

- [ ] Rotate the Neon password if it was ever shared in plaintext — do this in the Neon dashboard.
- [ ] `JWT_SECRET` is long and random, not the dev default.
- [ ] `DB_SYNCHRONIZE=false` in production. Use migrations to change the schema.
- [ ] `CORS_ORIGINS` lists only your actual frontend domain(s), not `*`.
- [ ] `.env` files are gitignored — never commit secrets.
