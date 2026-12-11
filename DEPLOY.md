# Shipping QuizRush

QuizRush is one Ionic + Capacitor codebase with three possible targets, plus a
separate NestJS API. You can ship any subset.

```
Ionic + Capacitor client  ──>  Web (Vercel)         <-- fastest
                          ──>  iOS  (App Store)      via Capacitor
                          ──>  Android (Play Store)  via Capacitor

NestJS API (server/)      ──>  Render / Railway      <-- needed for accounts + leaderboard
         └── PostgreSQL   ──>  Neon (already set up)
```

The client works fully offline on its own. The API only adds accounts, cloud
score sync, and the global leaderboard. Everything is gated behind the client
env var `VITE_API_BASE_URL` — unset it to ship a standalone offline web app.

---

## 1. Web client → Vercel (recommended first ship)

1. Push to GitHub (done).
2. [vercel.com](https://vercel.com) → **Add New Project** → import
   `danielpxh/QuizRush`.
3. Vercel auto-detects Vite from `vercel.json` (build `npm run build`, output
   `dist`, with an SPA rewrite so deep links like `/history` don't 404).
4. **Environment Variables** → add `VITE_API_BASE_URL` = your API URL from
   step 2 below (e.g. `https://quizrush-api.onrender.com/api`). Omit it to ship
   offline-only.
5. **Deploy.** You get a `https://<project>.vercel.app` URL.

Netlify works the same way (build `npm run build`, publish `dist`, add an SPA
redirect `/* /index.html 200`).

---

## 2. API → Render (needed for online features)

1. [render.com](https://render.com) → **New → Blueprint** → pick this repo.
   Render reads `server/render.yaml` (root dir `server`, build + start commands,
   health check at `/api/health`).
2. Set these secret env vars in the Render dashboard:
   - `DATABASE_URL` — your Neon connection string (**rotate the password first**,
     see Security below). SSL is auto-enabled when `DATABASE_URL` is set.
   - `JWT_SECRET` — a long random string (e.g. `openssl rand -base64 48`).
   - `CORS_ORIGINS` — your Vercel URL, e.g. `https://quizrush.vercel.app`.
3. Deploy. Copy the service URL and put `<url>/api` into the client's
   `VITE_API_BASE_URL` (step 1.4), then redeploy the client.

Railway is equivalent: new service from the repo, root `server`, build
`npm install && npm run build`, start `node dist/main.js`, same env vars.

### Database migrations (production)

`render.yaml` sets `DB_SYNCHRONIZE=false` for production safety. Create the
schema with the included migration instead of auto-sync.

Against a **fresh** database:

```bash
cd server
DATABASE_URL="<your prod url>" npm run migration:run
```

(If your Neon DB already has tables from earlier dev auto-sync, either point at a
new database/branch for production, or drop the dev tables first — the migration
assumes an empty schema.)

To change the schema later: edit the entities, then
`npm run migration:generate src/database/migrations/<Name>` and commit the
generated file.

---

## 3. Mobile apps → iOS / Android (Capacitor)

The same web build, wrapped natively. You need an Apple Developer account
($99/yr) and/or Google Play ($25 one-time).

```bash
npm run build          # produce dist/
npx cap sync           # copy web build into the native projects
npx cap open ios       # opens Xcode  -> Archive -> App Store Connect
npx cap open android   # opens Android Studio -> build AAB -> Play Console
```

Point the mobile build at your deployed API by setting `VITE_API_BASE_URL` in
`.env` before `npm run build`.

---

## Security checklist before going live

- [ ] **Rotate the Neon password** — it was shared in plaintext during setup, so
      reset it in the Neon dashboard and use the new string in Render/Railway.
- [ ] `JWT_SECRET` is a long random value (never the dev default).
- [ ] `DB_SYNCHRONIZE=false` in production (set by `render.yaml`); use migrations.
- [ ] `CORS_ORIGINS` lists only your real client origin(s), not `*`.
- [ ] `.env` files are gitignored (they are) — set secrets in the host dashboard.
```
