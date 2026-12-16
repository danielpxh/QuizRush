# Changelog

All notable changes to QuizRush, in reverse chronological order.
Written from a developer perspective — what changed, why, and what was fixed.

---

## [1.2.0] - Version 1 final (2026-12-16)

All milestone groups below ship together in the v1.2.0 release.

### frontend CI, Quiz pause tests, cleanup fixes

#### Added
- **Frontend CI workflow** (`.github/workflows/ci.yml`) — runs on every push and pull request: Node 20 checkout, `npm install` (plain install, since `package-lock.json` is currently out of step with `package.json`), `tsc --noEmit`, `eslint src`, `vitest` run, and the production build. Cypress/Playwright browser downloads are disabled via env vars to keep runners fast; the existing `android-build.yml` workflow is unchanged.
- **Quiz pause-mode page tests** (`tests/pages/Quiz.test.tsx`) — renders the Quiz page against a mocked QuizContext and asserts the pause button is absent for standard, daily, and custom games and present only in practice mode, locking in the practice-only pause behaviour introduced with Practice Mode.

#### Fixed
- **Result saving after an account switch** (`src/context/QuizContext.tsx`) — `finishQuiz` now lists `userId` in its `useCallback` dependencies, so finishing a quiz saves the result under the currently signed-in account instead of a stale `userId` captured when the callback was created.
- **BOM stripping and formula escaping in pack import/export** (`src/services/packFiles.ts`) — CSV/JSON BOM removal now matches the explicit `\uFEFF` character (an earlier edit had emptied the pattern), and the CSV formula-prefix guard's character class was corrected (`[+-]` was mis-escaped to `[+\-]`), restoring the apostrophe guard for `+`/`-`-prefixed cells.

#### Changed
- **Quiz toolbar spacing** (`src/pages/Quiz.css`) — the score badge gets trailing margin when it is the last toolbar element, since scored games no longer render a pause button beside it.
- **Repo hygiene** — removed unused imports (`informationCircleOutline` in `src/App.tsx`, the `CustomPack` type in `src/pages/Packs.tsx`), and `.gitignore` now keeps local Claude Code setup (`.claude/`, `CLAUDE.md`) out of the repository.

---

### Practice Mode from Home

#### Added
- **Practice Mode launch from Home** (`src/pages/Home.tsx`, `Home.css`) — a second outline button ("Practice Mode", pause icon) sits below Start Quiz behind an "or" divider, with an explainer note that practice can be paused and doesn't count toward scores or the leaderboard. It starts a normal quiz with the user's chosen category/difficulty/type/amount/timer but `mode: 'practice'`, so the same guardrails apply as missed-question practice: no history/stats save (`QuizContext.finishQuiz` skips practice), no leaderboard sync (`AuthContext.syncResult` returns early for practice), and the server leaderboard already excludes `mode = practice` rows.

#### Changed
- **Pause is practice-only** (`src/pages/Quiz.tsx`, `Quiz.css`) — the pause button, clock-stop, and pause overlay now render only when `config.mode === 'practice'`; scored games (standard/daily) have no pause at all, closing the loophole where the button existed in games intended to be uninterrupted (tab/app switching already doesn't stop the wall-clock timer). The quiz title prefixes "Practice" for practice sessions, and the pause-overlay icon selector was narrowed to its direct child icon.
- **Results page behaviour for practice** (`src/pages/Results.tsx`) — practice sessions started from Home (which carry a real category config) show a "Play again" button that refetches the same practice config; missed-question practice and custom-pack sessions keep the previous Done-only flow. The "Share score & link" button is hidden for practice sessions since there is nothing competitive to share.

---

### multi-format pack import/export + My Packs tab

#### Added
- **Pack file import** (`src/services/packFiles.ts`) — the Import button on the packs page now accepts JSON (QuizRush export, plain pack list, or an Open Trivia DB response), CSV, TSV, Excel `.xlsx`, OpenDocument `.ods`, and Aiken plain-text (Moodle format). The parser maps QuizRush and OpenTDB field names, decodes HTML entities, recognises true/false questions, auto-detects CSV separators (`;` from regional Excel exports), tolerates title rows above the header, understands both QuizRush columns (`question`, `correct`, `wrong1-3`, `difficulty`, optional `pack`) and Kahoot-style `Answer 1-4` option columns with text/number/letter correct-answer marks, groups rows into named packs, skips duplicate and incomplete questions with counts, and rejects files over 5 MB. Import results now report imported question counts plus skipped duplicate/incomplete rows in the toast.
- **Dependency-free spreadsheet reader/writer** (`src/services/spreadsheet.ts`) — `.xlsx`/`.ods` files are parsed (and written) directly: both formats are zip archives of XML, so the module reads the zip central directory, inflates entries with `DecompressionStream('deflate-raw')`, and walks the sheet XML with `DOMParser`. No third-party library was added to the bundle; a 20 MB per-entry cap guards against zip bombs.
- **Pack export in three formats** (`src/pages/Packs.tsx`) — the Export header action opens an action sheet offering JSON (device backup/migration), Excel `.xlsx`, and CSV; exports contain only complete questions. Downloadable Excel and CSV templates seed the expected columns, and CSV cells are escaped/prefixed so spreadsheet apps cannot execute exported content as formulas.
- **My Packs as a bottom tab** — `/tabs/packs` route with the albums icon and a `tab.packs` label (`en`/`es` in `src/i18n/translations.ts`); `Packs` is now an eagerly imported tab component (accepting a `tab` prop that hides its back button), replacing the lazy `/packs` full-screen route in `src/App.tsx`. `PackEditor` back-navigation retargeted to `/tabs/packs`.
- **Sample import fixtures** (`samples/import/`) — the same three questions in every supported format (including a Kahoot-style workbook), used as vitest fixtures and documented in `samples/import/README.md`.
- **PackFiles tests** (`tests/services/packFiles.test.ts`) — 18 cases: every sample format imports to identical questions, export→import round-trips preserve tricky content (quotes, non-ASCII, embedded delimiters, `=`-prefixed cells) across JSON/CSV/XLSX, templates import as-is, duplicate/incomplete questions are counted and skipped, and malformed inputs in every extension are rejected.

#### Fixed
- **Daily difficulty seed** (`src/services/daily.ts`) — `seed >> 8` replaced with `seed >>> 8` so the high bit of the seed can't propagate a negative shift result into the difficulty index.

#### Changed
- **Home page structure** (`src/pages/Home.tsx`, `Home.css`, `src/theme/variables.css`) — content is grouped under section headings (Daily Challenge, Free Play, Create Your Packs) with divider styling; the Daily Challenge button now states "Done for today" or "Start Daily Challenge" instead of repeating the heading, and the My Packs list entry was replaced by a "Make or import a pack" item pointing at the new tab. Segment buttons got narrower padding so "Medium" and "True / False" fit on narrow phones.
- **Community pack save copy** (`src/pages/CommunityPacks.tsx`) — save-toasts and aria labels renamed from "My Packs" to "your packs", matching the new tab wording.

---

### offline question bank, home splash screen, quiz timer fairness

#### Added
- **Offline question bank** (`src/data/offlineQuestions.json`) — a bundled JSON bank of OpenTDB questions (~330 KB) produced by the new server-side importer `server/import-questions/import-questions.mjs` (run via `npm run import:questions` in `server/`; the generated `question-bank.json` and `import-log.txt` are gitignored). `src/services/triviaApi.ts` merges it into the local fallback pool behind the built-in `LOCAL_QUESTIONS`, deduped by question text.
- **Home splash screen** (`index.html`, `src/pages/Home.tsx`, `src/theme/variables.css`) — a self-contained branded loading screen (SVG mark, animated tiles, dark-mode and `prefers-reduced-motion` support) renders before the app bundle downloads. An inline script only keeps it on the Home path (`/`, `/tabs/home`, `/index.html`) and force-removes it after 8s; Home dismisses it via `window.qrHideSplash()` (typed in `src/vite-env.d.ts`) once mounted, with a 1.2s minimum display so it never flashes. It is skipped entirely when the `qr-e2e` Cypress flag is set.
- **Offline category fallback test** (`tests/services/triviaApi.test.ts`) — asserts that with fetch failing, the offline pool serves only questions matching the requested category (e.g. Science: Computers, Mythology), for two different categories.
- **Home failure toast** (`src/pages/Home.tsx`) — starting a quiz (daily or configured) that can't assemble any questions now shows a "Couldn't load … questions" toast instead of failing silently.

#### Fixed
- **Offline fallback ignored the chosen category** — `localFallback()` in `src/services/triviaApi.ts` no longer relaxes the category when falling back to the local pool; it filters the merged built-in + offline bank by the requested category and returns nothing rather than serving a different subject.
- **Duplicate questions in prefetch pool** — background prefetch batches could append questions already cached under the same key; merges are now deduped by question text (`triviaApi.ts`).
- **Duplicate questions in server pool** — refills and banked remainders could double-store a question; `server/src/questions/question-pool.service.ts` now stores pools via `uniqueById()` on every write.
- **Timer drift when tab/app is backgrounded** — `src/components/Timer.tsx` now ticks against a computed wall-clock deadline instead of accumulating interval callbacks, so throttled or suspended intervals no longer slow the countdown; the remaining time is snapshotted on teardown and restored on resume/pause.
- **Quiz timer paused on app background** — `src/pages/Quiz.tsx` no longer pauses the clock when the app loses visibility (the `useAppActive` hook was removed); only the manual pause button stops the timer, and an answer submitted after the per-question deadline is recorded as a timeout instead of a scored answer.
- **Header brand layout on Terms/Privacy** — wrapping the `IonBackButton` in `IonButtons` (`src/pages/Privacy.tsx`, `src/pages/Terms.tsx`) keeps the back button and the `BrandLink` title on the same toolbar row.

#### Changed
- **Community pack list actions** (`src/pages/CommunityPacks.tsx`, `.css`) — replaced the icon-only clear buttons with labelled **Play** and outline **Save** buttons, and the download-count `IonBadge` with a styled text span showing "1 download / N downloads".
- **Brand link markup** (`src/components/BrandLink.tsx`) — logo + page label now sit inside a `qr-tab-brand-row` flex span so the label stays beside the wordmark inside the router link's `<a>`.

---

### Community packs, Achievements/About tabs, avatars, sound fix

#### Added
- **Clickable header brand** (`src/components/BrandLink.tsx`, plus `src/theme/variables.css`) — the QuizRush logo + page-title header brand is now a single shared component rendered as an `IonRouterLink` to `/`, so tapping the logo anywhere in the app chrome navigates to the bare app URL (which renders Home directly, no redirect hop). Replaced the duplicated `qr-tab-brand` markup across all page headers (Settings, About, Account, Achievements, Leaderboard, Community incl. its offline branch, My Packs, Pack Editor, Results, Shared Result, Forgot/Reset password, Terms, Privacy); pages that still use `Logo` elsewhere (auth heads, About hero, Settings footer) keep that import. New `.qr-tab-brand--link` styles reset anchor chrome and add tap feedback.
- **Bare-URL Home + canonical URL handling** — the root route in `src/App.tsx` now renders the tab shell directly (`<Route exact path="/"><Tabs /></Route>`) instead of redirecting to `/tabs/home`, and the tab shell's inner `IonRouterOutlet` gained an exact `/` route rendering `Home`, so `https://quizrushfast.vercel.app/` shows the Home tab with no redirect hop and keeps `/` in the address bar until a tab is tapped. `/tabs/home` still works unchanged. `vercel.json` now sets `"trailingSlash": false` so any trailing-slash request (e.g. `/tabs/home/`) 308-redirects to the clean form, and adds a permanent vanity redirect `/play` → `/tabs/home` as a short shareable entry link; existing share/SPA rewrites untouched.
- **Community Packs tab** (`src/pages/CommunityPacks.tsx` + `.css`) — new `/tabs/community` tab listing packs published to the server. Search bar (debounced), Newest/Popular segment sort, tag chips, download counts, pull-to-refresh, infinite scroll pagination (20 per page), and per-pack actions: Save-to-My-Packs (persists a local `CustomPack` via `QuizContext.savePack`) and Play (starts a custom quiz immediately). A Publish modal lets signed-in users publish one of their local packs with an optional description and tags. Shows an offline explainer when `VITE_API_BASE_URL` is unset.
- **Community pack sort & filter controls** — the segment was replaced by a funnel-toggled toolbar with a Sort select (Newest first, Most downloaded, Name A–Z, Most questions), a multi-select Tags filter populated from the tags visible in loaded packs, and a minimum-question-count filter (Any/5+/10+/20+). All three run server-side (`GET /api/community-packs` now accepts `sort=newest|popular|name|questions` and `minQuestions`, and `tags` keeps AND semantics across comma-separated values; `CommunityPacksService.findAll` orders/filters by `questionCount` and `name` via the query builder). Filter changes reload page one; a filter button highlights while any search/sort/filter is active, with Clear-search-and-filters actions and a "Showing X of Y" count row.
- **Legal pages for compliance** — full-screen `/terms` (Terms of Service: acceptance, service description, account rules incl. minimum age and termination for abuse, user-content licence for published community packs plus prohibited-content rules, acceptable use, OpenTDB CC BY-SA attribution and Cloudinary/Resend processor mentions, no-warranty and liability limits, change process, GitHub contact) and `/privacy` (Privacy Policy: minimal-data summary, device-only data list vs server-side account data list, Cloudinary profile-picture handling, Google sign-in scope, password-reset email handling, explicit no-ads/no-trackers/no-profiling statement, retention and deletion paths including a deletion request route, children's section, security notes). Shared `Legal.css` prose styling; both pages pre-warmed lazy routes in `App.tsx` with back-navigation to Settings.
- **Settings legal section** — new "Legal" list linking to the Terms and Privacy pages; labels localised (`settings.legal`, `settings.terms`, `settings.privacy` in `en`/`es`).
- **Community Packs API** (new `server/src/community-packs/` module) — `CommunityPack` entity (`community_packs` table: name, description, author FK with `SET NULL`, author display-name snapshot, `questions_json` text column, question count, tags, download count, timestamps; indexes on `createdAt` and `downloadCount`). Endpoints: `GET /api/community-packs` (search/tags/sort/limit/offset with `ILIKE` filters), `GET /api/community-packs/:id`, `POST /api/community-packs` (JWT-guarded publish, validated by `CreateCommunityPackDto` incl. nested `PackQuestionDto` with size caps), `POST /api/community-packs/:id/download` (increments counter, returns full pack), `DELETE /api/community-packs/:id` (author-only). Module registered in `app.module.ts`; entity added to `database.module.ts` and the migration `data-source.ts`.
- **Curated community seed** (`server/src/community-packs/community-packs.seed.ts`) — six starter packs (Science & Nature, World Geography, Movies & TV, History Highlights, Video Game Vault, Music Chart-Toppers; 10 questions each, multiple-choice + true/false) authored by `QuizRush Team`, inserted automatically at boot when the table is empty (`CommunityPacksService.onModuleInit`, best-effort/never crashes startup).
- **About tab** (`src/pages/About.tsx` + `.css`) — new `/tabs/about` route with app hero (logo, version, tagline), built-with list, external links (source, Open Trivia DB, license), and a privacy summary; Settings gained an "About QuizRush" link. Tab labels added to `en`/`es` dictionaries (`tab.achievements`, `tab.community`, `tab.about`).
- **About page link updates** — removed the "Built with" tech-stack list (the hero already shows the version), and replaced the placeholder "Source code" link with the developer's GitHub profile (`@danielpxh` → `https://github.com/danielpxh`); Open Trivia DB and license links remain.
- **Profile pictures via Cloudinary** — `src/services/cloudinary.ts` uploads an avatar straight from the client using an unsigned preset and returns a face-centred 256×256 CDN transform URL. Account page renders the avatar image over the initial-based fallback, with a camera button (in the avatar corner and the edit-profile list) that opens the system image picker; uploads call `PATCH /auth/me { avatarUrl }`. `avatarUrl` added to the `User` entity (`avatar_url`, nullable), `UpdateProfileDto` (URL-validated), `AuthService.updateProfile` patch handling, `AuthResult.user`, `StoredAuth`, and `AuthUser`; `isCloudinaryConfigured()` hides the UI gracefully when env vars are missing. Public values (`VITE_CLOUDINARY_CLOUD_NAME=nsp8pnz9`, unsigned preset `quizrush-avatars`) were added to `.env`, `.env.production`, and `.env.example`; the API key/secret live only in gitignored `server/.env(.production)` (server-side admin use — never in `VITE_` vars, which ship in the JS bundle). The unsigned preset was provisioned on the account via the Cloudinary Admin API.
- **Achievements tab** — the History tab (`/tabs/history` → `/tabs/achievements`, trophy icon) now leads with the achievements grid, followed by stats tiles, practice-missed CTA, category breakdown, and the games list.
- **History filtering** — new collapsible filter toolbar on the Achievements tab games list: category text search (debounced), difficulty filter (any/easy/medium/hard), and sort (newest, oldest, best score, best accuracy), with a match-count indicator and a clear-filters empty state. All client-side over the ≤50-entry local history, so no pagination was needed.

#### Fixed
- **Finish-sound spam at quiz end** — the `finished` effect in `Quiz.tsx` could re-fire because `finishQuiz`'s `useCallback` identity changed mid-async (deps include state mutated during save/sync), replaying the `finish` arpeggio non-stop. Added a `finishCalledRef` guard (reset on new quiz start), moved `playSound('finish')` to the guarded call site in `Quiz.tsx`, and dropped the now-unused `settings.sound` dependency from `finishQuiz` in `QuizContext.tsx`.
- **Stale prefetch polluting the question pool** — background prefetch jobs could write into `questionPool` after `clearQuestionCache()` ran, so a later fetch served a stale batch. Added a `poolEpoch` counter bumped on clear; in-flight jobs discard their write when the epoch moved (`src/services/triviaApi.ts`).
- **Flaky triviaApi tests** — `tests/services/triviaApi.test.ts` now mocks `../../src/services/backend` (forcing the no-backend path) so stubbed fetches map 1:1 onto OpenTDB calls regardless of a developer's local `.env` (`VITE_API_BASE_URL` was consuming the first mock response), and un-stubs globals/settles microtasks between cases. Two previously failing tests (HTML-entity decoding, 429 retry) plus one unhandled error now pass.
- **Backend specs out of date with DI** — `server/test/auth.service.spec.ts` now provides a mocked `MailService` and posts `identifier` (not the removed `email` field) per `LoginDto`; `server/test/scores.service.spec.ts` provides the `SharedResult` repository token. Backend suite: 12/12 passing; frontend suite: 69/69 passing; both `tsc --noEmit` clean.

#### Changed
- **Tab bar** — five tabs: Home, Ranks, Achievements (replaces History), Community, Settings; About is reachable from Settings and `/tabs/about`. `src/App.tsx` routes updated (`/tabs/achievements`, `/tabs/community`, `/tabs/about`).
- `src/services/backend.ts` — added typed client functions/types for community packs (`fetchCommunityPacks`, `fetchCommunityPack`, `downloadCommunityPack`, `publishCommunityPack`, `deleteCommunityPack`) and `avatarUrl` in `UpdateProfilePayload`/`AuthUser`; removed a duplicated Google OAuth block introduced during editing.
- Community-pack downloads increment the server counter and persist locally under id `cp_<uuid>` so re-downloads overwrite rather than duplicate.

---

### Android platform + Capacitor upgrade

#### Added
- **Android platform** — ran `npx cap add android` to generate the native Android project under `android/`. App ID `io.quizrush.app`, targets all 6 Capacitor plugins (app, haptics, keyboard, preferences, share, status-bar).
- **GitHub Actions CI** — `.github/workflows/android-build.yml` builds a debug APK on every push to `main` and on manual trigger. Steps: Node 22 + Java 21 setup → `npm ci` → `npm run build` → `npx cap sync android` → `./gradlew assembleDebug`. APK uploaded as a downloadable artifact (`quizrush-debug-{run_number}`) retained for 30 days. `VITE_API_BASE_URL` falls back to the production Railway URL if the GitHub secret is not set.

#### Changed
- **Capacitor upgraded to `^7.6.11`** — `@capacitor/core`, `@capacitor/ios`, `@capacitor/android`, and `@capacitor/cli` all pinned to `^7.6.11` to satisfy peer dependency requirements for the Android package.

---

### auth extensions + data isolation

#### Added
- **JWT token revocation** — added `token_issued_after` column (integer, Unix seconds, default 0) to `users`. `JwtStrategy.validate()` now rejects any token where `iat < user.tokenIssuedAfter`. `AuthService` bumps this timestamp whenever a password changes (via profile update or password reset), immediately invalidating all existing sessions on all devices. `POST /api/auth/revoke-sessions` (JWT-guarded) lets a user manually bump the timestamp — "log out all devices". `AuthContext.logoutAllDevices()` calls the endpoint then clears the local session. Account sign-out alert has a new "Log out all devices" option.
- **DB migration** `1733900000004-TokenRevocation` — adds `token_issued_after` column.

#### Added
- **Forgot / reset password** — `POST /api/auth/forgot-password` accepts an email, generates a 32-byte random token, stores its SHA-256 hash + 1-hour expiry on the user row, and sends a reset link via Resend. `POST /api/auth/reset-password` validates the token hash, sets the new password, and clears the token. The endpoint always returns the same response regardless of whether the email exists (no user enumeration).
- **Resend email integration** — `MailService` wraps the Resend SDK. Configured via `RESEND_API_KEY` and `RESEND_FROM`. Email errors are caught and logged without rethrowing.
- **Username or email login** — `LoginDto.identifier` replaces `LoginDto.email`. The service detects email vs display name by the presence of `@`. Frontend label changes to "Email or username" on the sign-in form.
- **Google OAuth** — `passport-google-oauth20` strategy, `GET /api/auth/google` → Google consent screen, `GET /api/auth/google/callback` → resolves profile, finds/creates/links the account, redirects to `APP_URL/auth/callback?token=...`. Account linking: matching email auto-links an existing account. Google-only accounts have `passwordHash = null`.
- **`AuthCallback` page** (`src/pages/AuthCallback.tsx`) — `/auth/callback` route picks up Google redirect params, saves session, pushes to home.
- **`ForgotPassword` page** (`src/pages/ForgotPassword.tsx`) — email input with sent-confirmation state.
- **`ResetPassword` page** (`src/pages/ResetPassword.tsx`) — reads token from query string, password strength bar, redirects to sign-in on success.
- **"Forgot password?" link** and **"Continue with Google" button** added to the Account sign-in form.
- **DB migration** `1733900000003-AuthExtensions` — adds `reset_password_token`, `reset_password_expires`, `google_id` columns; makes `password_hash` nullable.
- **`AppConfig`** extended with `resend`, `google`, and `appUrl` config keys.

#### Fixed
- **`GoogleStrategy` crash on missing credentials** — the strategy previously threw `OAuth2Strategy requires a clientID option` on startup when `GOOGLE_CLIENT_ID` was not set in the environment (e.g. Railway before vars were configured). Now detects missing credentials, logs a warning, and uses placeholder values so the server boots normally. Google endpoints remain non-functional until real creds are set.
- **Per-user local data isolation** — all Capacitor Preferences keys are now namespaced by `userId` (e.g. `quizrush.history.<userId>`). Previously all users on the same device shared a single flat keyspace, so logging out Account A and into Account B would show Account A's history. Guest sessions (not signed in) continue to use the legacy flat keys so existing data is preserved. `QuizContext` reloads all persisted data automatically whenever `user.id` changes.

#### Changed
- `User` entity — `passwordHash` is now `nullable: true`. New fields: `resetPasswordToken`, `resetPasswordExpires`, `googleId`.
- `UsersService` — added `findByGoogleId`, `findByResetToken`. `create()` accepts optional `passwordHash` and `googleId`.
- `AuthModule` — registers `GoogleStrategy` and `MailService`.
- `LoginDto` — `email` replaced by `identifier` (email or display name).
- `AuthService.login()` — branches on `@` to call `findByEmail` or `findByDisplayName`.
- `AuthContext` — `login(email, ...)` → `login(identifier, ...)`, added `forgotPassword`, `resetPassword`, `handleGoogleCallback`.
- `backend.ts` — `login({ email })` → `login({ identifier })`, added `forgotPassword`, `resetPassword`, `getGoogleAuthUrl`, `parseGoogleCallback`.
- `QuizContext` — now reads `user.id` from `AuthContext` and passes it to every storage call. `useEffect` dependency on `userId` triggers a full data reload on account switch.
- `storage.ts` — all storage functions accept an optional `userId` parameter. Keys are namespaced when a `userId` is provided.

---

### routing + infrastructure polish

#### Fixed
- **Quiz quit blank screen** — navigating from full-screen pages (`/quiz`, `/results`, `/shared-result`, `/history`) to `/tabs/home` used `'back'` as the Ionic router direction. Because `/quiz` lives in the outer `IonRouterOutlet` and `/tabs/home` lives in the inner tab outlet, Ionic could not resolve a backward animation across outlet boundaries and left the content area blank. Changed all such navigations to `'root'` direction, which resets the navigation stack cleanly regardless of outlet nesting.
- **Vercel cron removed** — Vercel hobby plan limits crons to once per day. The 5-minute keep-alive cron was blocking deployment. Removed the `crons` block from `vercel.json`; the ping cron is now handled externally via [cron-job.org](https://cron-job.org).

#### Added
- **Railway keep-alive** (`api/ping.ts`) — a Vercel serverless function at `/api/ping` that hits the Railway backend health endpoint. Used by external cron services (cron-job.org) to prevent Railway free-tier sleep, which also keeps the NestJS background cron (question pool refill) firing on schedule.
- **Railway config** (`server/railway.json`) — Nixpacks build, start command, and health check path so Railway auto-detects the deployment without manual configuration.

---

## [2.1.0] — server-side question pool + cron

### Added
- **`@nestjs/schedule` background cron** — the backend now runs a scheduled job every 10 minutes that pre-fills a server-side in-memory question pool (200 questions per filter combination). The pool warms common slots on startup via `OnModuleInit`. User requests are served from RAM instead of triggering DB queries.
- **Low-water refill** — when a pool slot drops below 50 remaining questions, an immediate background refill fires without blocking the in-flight request.
- **Fallback on cold miss** — if the pool is empty (first request before the cron has run, or a novel filter combination), it falls through to a direct DB query so users are never blocked.
- **`QuestionPoolService`** (`server/src/questions/question-pool.service.ts`) — injectable singleton holding the pool map, the `@Cron` decorator, and the slot key logic.
- `ScheduleModule.forRoot()` registered in `AppModule`.

### Changed
- `QuestionsController` now calls `pool.serve()` instead of `questions.find()` directly.

---

## [2.0.0] — shareable result URLs with Open Graph embeds

### Added
- **`SharedResult` entity** (`server/src/scores/shared-result.entity.ts`) — stores a public snapshot of a finished quiz. UUID primary key acts as the opaque share token.
- **`POST /scores/share`** — no auth required, saves the snapshot and returns `{ id: uuid }`. Guests and signed-in users can both share.
- **`GET /scores/share/:id`** — public endpoint, returns the snapshot by UUID. Used by both the OG edge function and the in-app share page.
- **Migration** `1733900000002-SharedResults` — creates the `shared_results` table.
- **Vercel serverless function** (`api/share/[id].ts`) — when a share URL (`/share/<uuid>`) is opened, this function fetches the snapshot from the backend and returns a full HTML page with Open Graph and Twitter Card meta tags. Social platforms (Discord, iMessage, Twitter/X) read these for rich link preview cards. Humans are redirected to the leaderboard after 2 seconds.
- **`vercel.json` rewrite** — `/share/:id` routes to `/api/share/:id` before the SPA rewrite.
- **`SharedResultPage`** (`src/pages/SharedResult.tsx`) — in-app route at `/share/:id` that renders the result card with a "Play QuizRush" CTA for users who open the link in a browser with the app installed.
- **`/share/:id` route** registered in `App.tsx`.
- **`createSharedResult` / `getSharedResult`** added to `backend.ts`.
- **`share.ts` updated** — saves a snapshot before sharing to get a real URL. Passes the display name when signed in so the OG title is personalised. All three share paths (native, Web Share API, clipboard) now include the unique URL.
- **186 extra questions** seeded via `server/scripts/extra-questions.sql` across 10 hand-authored categories: Pop Culture & Movies, Music, Technology & Gaming, Food & Cooking, Sports, Science & Space, World History, Animals & Nature, Geography, Internet & Meme Culture.

### Changed
- `ScoresService` — added `SharedResult` repository injection, `createShared()`, and `getShared()` methods.
- `ScoresModule` — registers `SharedResult` entity.
- `DatabaseModule` / `data-source.ts` — `SharedResult` added to entity list.
- `Results.tsx` — passes `user.displayName` to `shareResult()`.

---

## [1.9.0] — account profile editing + Remember Me + UI polish

### Added
- **`PATCH /auth/me`** — authenticated endpoint to update display name, email, or password. Email and password changes require `currentPassword` for verification. Returns a fresh JWT so the client session updates immediately.
- **`UpdateProfileDto`** — validation DTO for the patch endpoint.
- **`UsersService.update()`** — partial update method used by `AuthService.updateProfile()`.
- **Profile edit UI** in `Account.tsx` — tapping Display name, Email, or Password opens an inline edit form with current-password verification for sensitive fields. Toast confirms each save.
- **Remember Me checkbox** on the sign-in form — when unchecked, the JWT is kept in memory only (not persisted to `Capacitor.Preferences`), so the session ends when the app closes.
- **Password visibility toggle** — eye icon on all password fields (larger icon, `1.35rem`).
- **Password strength bar** on the register form — lightweight 0–4 score (length, uppercase, digits, symbols) with colour-coded segments and a label (Too short → Weak → Fair → Good → Strong).
- **Sign-out confirmation alert** — "Keep history" vs "Clear history" so local quiz history isn't silently retained after signing out.
- **Logo + wordmark header** added to Account, Results, Packs, and PackEditor pages (consistent with Home/History/Settings/Leaderboard).
- **Pack import/export** (`Packs.tsx`) — export downloads all packs as a dated JSON file; import reads a JSON file (single pack or array), assigns fresh IDs to avoid collisions, and shows a toast with the import count.
- **Sticky Save button** in PackEditor — `position: sticky; bottom: 0` with a border and safe-area padding.
- **Offline banner** in Quiz — now uses the display font, a warning border, and an icon prefix. More readable than the original plain text.

### Fixed
- `JWT_EXPIRES_IN` empty string crash — `??` only guards `null`/`undefined`; an empty string would reach `jsonwebtoken` and throw. Changed to `||` in both `configuration.ts` and `auth.module.ts` so an empty value falls back to `'7d'`.
- **Quiz quit blank screen** (first fix attempt) — added `navigatingAway` ref to prevent the `noQuiz` effect from firing a second `router.push` after `quit()` already navigated, which was causing the Ionic router stack to double-push and blank the outlet. Also reset the ref when `total > 0` so quitting a second quiz in the same session wasn't blocked by the stale flag.

---

## [1.8.0] — questions database (Option 3) + routing fixes

### Added
- **`Question` entity** (`server/src/questions/question.entity.ts`) — stores OpenTDB-sourced questions in Postgres. Indexed on `categoryId × difficulty × type` for fast filtered queries.
- **Migration** `1733900000001-QuestionsTable` — creates the `questions` table with indexes.
- **`QuestionsModule`** — `QuestionsService` (filtered random query via `RANDOM()`), `QuestionsController` (`GET /api/questions`), registered in `AppModule`.
- **`seed-questions.ts`** — one-off script that pulls all OpenTDB categories × 3 difficulties in batches of 50 with a 5.5-second gap between requests (OpenTDB rate limit). Idempotent — skips categories already at target count. Run via `npm run seed:questions`.
- **`mark-initial-migration.mjs`** — one-off helper for databases where tables already existed from `DB_SYNCHRONIZE=true` before migrations were introduced. Marks the initial migration as executed so the runner skips it.
- **`fetchQuestionsFromBackend()`** in `backend.ts` — calls `GET /api/questions` on the QuizRush API.
- **Three-layer question fallback** in `triviaApi.ts`: (1) in-memory pool → (2) backend DB → (3) OpenTDB → (4) local bank. Batch size increased to 50. OpenTDB retries reduced to 1 for fast failover. If the backend DB returns fewer questions than requested (e.g. a niche category), the shortfall is topped up from OpenTDB rather than silently returning a short set.

### Fixed
- **`/quiz` direct URL blank** — `<Redirect to="/home">` inside the outer `IonRouterOutlet` targeted `/home`, which only exists in the inner tab outlet. Replaced with a `useEffect` that calls `router.push('/tabs/home', 'root', 'replace')` and renders a bare `<IonPage />` placeholder while the effect fires.
- **`/account` direct URL blank** — lazy full-screen routes wrapped in `Suspense` with a bare `IonProgressBar` fallback caused `IonRouterOutlet` to wrap the fallback in an `ion-page` div at `z-index: 101` that was never cleaned up, covering the active page. Fixed by pre-warming all lazy chunks at module evaluation time (kicking off the `import()` immediately so the lazy Promise resolves before navigation) and removing `Suspense` from inside `IonRouterOutlet`.
- **Black Home screen** — eagerly importing all full-screen pages caused `IonRouterOutlet` to mount every page on startup and stack a hidden page (`ion-page-hidden`, `z-index: 101`) over Home. Reverted to lazy imports with pre-warming to get the best of both: no Suspense fallback ghost page, and no eager mount stacking issue.
- **Tabs routing rewrite** — moved tab routes under `/tabs/*` prefix (`/tabs/home`, `/tabs/history`, etc.) so the outer outlet's `<Route path="/tabs">` never accidentally matches full-screen paths like `/quiz` or `/account`. Previously `<Route path="/">` matched everything and caused the tab shell to render on top of full-screen pages.
- **`startQuiz` loading stuck** — added `try/catch` so `setLoading(false)` always runs even if `fetchQuestions` throws. Used a local `qs` variable for the return value to avoid a stale closure.

---

## [1.7.0] — deploy config, migrations, Vercel + Render

### Added
- **`vercel.json`** — Vite build config (`npm run build`, `dist` output), SPA rewrite rule so deep links serve `index.html`.
- **`server/render.yaml`** — Render blueprint (root `server/`, build command, start command, health check at `/api/health`, env var declarations with `sync: false` for secrets).
- **TypeORM migrations** — `InitialSchema1733900000000` creates `users`, `scores`, their constraints, and indexes. `DB_SYNCHRONIZE=false` set for production via `render.yaml`.
- **`DEPLOY.md`** — full deployment walkthrough for Vercel, Render/Railway, Neon, and mobile.

---

## [1.6.0] — i18n + Cypress E2E

### Added
- **i18n** (`src/i18n/`) — `I18nContext` with `en` and `es` translations, auto-detects device language, persisted preference. All tab labels and settings strings translated.
- **Cypress e2e specs** — `cypress/e2e/test.cy.ts` (quiz flow), `cypress/e2e/deeplink.cy.ts` (direct URL loads for `/history`, `/settings`, `/leaderboard`).
- **`qr-e2e` localStorage flag** — sets `animated: false` on `setupIonicReact` during Cypress runs so the DOM settles immediately without animation delays.

---

## [1.5.0] — custom quiz packs + Docker

### Added
- **Custom packs** (`src/pages/Packs.tsx`, `src/pages/PackEditor.tsx`) — create, edit, play, and delete named question sets. Questions support multiple-choice and true/false types with per-question difficulty.
- **`packToQuestions()`** (`src/services/customPacks.ts`) — converts a `CustomPack` into playable `Question[]`, filtering incomplete questions and reshuffling answers.
- **`startCustom()`** in `QuizContext` — starts a custom pack game without hitting the API, using `mode: 'custom'` so the result isn't synced to the leaderboard.
- **`docker-compose.yml`** (`server/`) — Postgres service for local dev; optional `full` profile adds the NestJS API container.
- **`RUNNING.md`** — step-by-step local run guide for both cloud Postgres (Neon) and local Docker paths.

---

## [1.4.0] — Ionic client wired to backend API

### Added
- **`backend.ts`** (`src/services/backend.ts`) — typed API client over `fetch` with a 10-second timeout, `AbortController`, error extraction, and `ApiError` class.
- **`AuthContext`** — `AuthProvider` wrapping the app; persists JWT + user to `Capacitor.Preferences`; exposes `login`, `register`, `logout`, `syncResult`.
- **`syncResult()`** — after finishing a quiz, submits the score to `POST /api/scores` if signed in. Best-effort: a failed sync is non-fatal.
- **Account page** (`src/pages/Account.tsx`) — sign-in / register form with floating labels, segment switch, error display. Shows profile view when signed in.
- **Leaderboard page** wired to `GET /api/leaderboard` — shows all-time and weekly boards; "Online play is off" empty state when `VITE_API_BASE_URL` is unset.
- **`isBackendConfigured()`** — guards all API calls; returns false when `VITE_API_BASE_URL` is empty, keeping the app fully usable offline.
- **`VITE_API_BASE_URL`** env var — only needed for online features; described in `.env.example`.

---

## [1.3.0] — NestJS backend

### Added
- **`server/`** — standalone NestJS application, TypeScript ESM, `@nestjs/typeorm` + `pg`.
- **`User` entity** — `id` (UUID), `email` (unique), `displayName` (unique), `passwordHash`, `createdAt`.
- **`Score` entity** — linked to `User`, stores `score`, `correctCount`, `total`, `bestStreak`, `totalTimeMs`, `categoryName`, `difficulty`, `mode`. Indexes on `(user, createdAt)` and `(mode, createdAt)`.
- **`AuthModule`** — `POST /auth/register`, `POST /auth/login` (bcrypt, 10 rounds), `GET /auth/me`. JWT via `@nestjs/passport` + `passport-jwt`. `JwtAuthGuard` and `@CurrentUser()` decorator.
- **`ScoresModule`** — `POST /scores` (auth required), `GET /scores/me`.
- **`LeaderboardModule`** — `GET /leaderboard?period=all|weekly`. Groups by user, takes `MAX(score)`, orders descending. Weekly filters by `created_at >= 7 days ago`.
- **`HealthController`** — `GET /api/health` returns `{ status: "ok", timestamp }`.
- **`ConfigModule`** — typed `AppConfig` interface, reads `PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `DATABASE_URL`, `DB_*`, `DB_SYNCHRONIZE`, `DB_SSL`, `CORS_ORIGINS`.
- **`DatabaseModule`** — `TypeOrmModule.forRootAsync`, prefers `DATABASE_URL` (Neon/Railway/Render), falls back to individual `DB_*` vars. Auto-enables SSL when `DATABASE_URL` is set.
- Global `ValidationPipe` with `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`.
- CORS enabled via `CORS_ORIGINS` env var (comma-separated).

---

## [1.2.0] — daily challenge, practice, stats, share, pause (v1.1.0 tag)

### Added
- **Daily Challenge** (`src/services/daily.ts`) — `dailyConfig()` derives a stable quiz config from the current date using a seeded PRNG. `DailyState` tracks last completed day and consecutive-day streak. Persisted via `Capacitor.Preferences`.
- **Practice mode** — `startPractice()` in `QuizContext` takes the wrong-answer records from a previous game, reshuffles multiple-choice options, and starts an untimed `mode: 'practice'` session. Practice results are not saved to history.
- **Category stats** (`src/services/categoryStats.ts`) — aggregates per-category accuracy from history. Displayed on the History page.
- **Achievements** (`src/services/achievements.ts`) — 8 badges (first game, perfect score, speed demon, streaks of 5/10, 10/25/50 games played). Computed from history on demand; displayed on History.
- **Share** (`src/services/share.ts`) — `Capacitor.Share` (native) → Web Share API → clipboard fallback chain.
- **Pause / resume** — `manualPaused` state in `Quiz.tsx`; auto-pause via `useAppActive` hook when the app is backgrounded. Paused time is excluded from per-question scoring by tracking `pauseStart` and shifting `questionStart` on resume.
- **Sound** (`src/services/sound.ts`) — correct/wrong/finish audio via the Web Audio API. `unlockAudio()` called on first user gesture to satisfy browser autoplay policy.
- **`useAppActive` hook** — listens to `Capacitor.App` `appStateChange` event; returns `false` when backgrounded.
- **In-memory question pool** in `triviaApi.ts` — `questionPool` Map keyed by `categoryId|difficulty|type`; `prefetch()` background-fills after serving; `warmQuestions()` exposed for the Home screen to call on mount.
- **Session token management** — requests and persists an OpenTDB session token; handles `RC_TOKEN_EMPTY` (reset) and `RC_TOKEN_NOT_FOUND` (re-request) transparently.
- **Rate limit backoff** — `fetchBatch` retries up to `MAX_RATE_LIMIT_RETRIES` times with `RATE_LIMIT_BACKOFF_MS` delay on `RC_RATE_LIMIT` or HTTP 429.
- **Vitest unit tests** (`tests/`) — `scoring.test.ts`, `practice.test.ts`, `achievements.test.ts`, `categoryStats.test.ts`, `daily.test.ts`.

---

## [1.1.0] — UI redesign + routing fix (v1.0.0 tag area)

### Changed
- **Full UI redesign** — flat design system with no gradients. Brand colours: electric indigo (`#4f46e5`) primary, warm coral secondary. Typography: Space Grotesk display font + Inter body. `--qr-surface`, `--qr-border`, `--qr-radius` CSS tokens across all pages.
- **Logo** (`src/components/Logo.tsx`) — hand-built SVG: rounded square card with a lightning bolt knocked out, corner dot. No external image dependency. Adapts to dark mode via CSS class variables.
- **Tab headers** standardised — all tabs use `<Logo size={30} />` + page name separated by a vertical divider (`.qr-tab-brand` / `.qr-tab-page`).

### Fixed
- **Single-mount tabs routing** — the original single `Suspense` wrapping the entire `IonRouterOutlet` aborted the inner outlet's first route match when any lazy page suspended. Fixed by eagerly importing all four tab pages and giving each lazy full-screen page its own `Suspense` boundary.
- **Scores indexes** — added `@Index(['user', 'createdAt'])` and `@Index(['mode', 'createdAt'])` to the `Score` entity for the leaderboard aggregate query pattern.

---

## [1.0.0] — initial build (v1.0.0 tag)

### Added
- **Ionic React + Capacitor scaffold** — Vite, TypeScript, `@ionic/react`, `@capacitor/core`, `@capacitor/preferences`, `@capacitor/haptics`.
- **Quiz engine** (`src/context/QuizContext.tsx`) — `startQuiz()`, `answer()`, `finishQuiz()`, `resetGame()`. Tracks `questions`, `currentIndex`, `records`, `score`, `streak`, `loading`, `offline`.
- **Scoring** (`src/services/scoring.ts`) — `pointsForAnswer()` scales by difficulty (`easy` ×1, `medium` ×1.5, `hard` ×2), speed (linear bonus up to `timePerQuestion`), and streak multiplier (capped at 3×). `summarize()` computes `correctCount`, `totalTimeMs`, `bestStreak` from records.
- **OpenTDB integration** (`src/services/triviaApi.ts`) — `fetchQuestions()` with `fetchJson()` helper, HTML entity decoding (`decodeHtml()`), answer shuffling, question normalisation. Handles `RC_NO_RESULTS` by halving the requested amount and retrying.
- **Local fallback bank** (`src/data/localQuestions.ts`) — bundled question set covering General Knowledge, Science, Geography, History, Film, Music, Video Games. Used when OpenTDB is unreachable.
- **Storage** (`src/services/storage.ts`) — `Capacitor.Preferences` wrappers for `saveResult`, `loadHistory`, `clearHistory`, `saveSettings`, `loadSettings`, `saveSessionToken`, `loadSessionToken`, `clearSessionToken`, `saveAuth`, `loadAuth`, `clearAuth`, `savePacks`, `loadPacks`, `saveDaily`, `loadDaily`.
- **Home page** — category selector (13 categories), difficulty segment, question type segment, amount selector (5/10/15/20), timer selector (none/10s/20s/30s). `warmQuestions()` called on selection change with 600ms debounce.
- **Quiz page** — per-question progress bar, streak badge, score badge, pause/resume button, answer buttons with correct/wrong/muted reveal states, 1.1s reveal delay before advancing, quit confirmation alert.
- **Results page** — medal emoji + title, score, accuracy, best streak, total time grid, play again / share / home actions, per-question review list.
- **History page** — list of last 50 results with score, accuracy, category, date. Per-category stats. Practice mode entry point. Clear history button.
- **Settings page** — sound toggle, haptics toggle, theme selector (light/dark/system), language selector. All persisted.
- **`AnswerButton` component** — four states: idle, correct, wrong, muted. CSS transitions on background colour.
- **`Timer` component** — SVG circular progress ring. Resets on `resetKey` change. Calls `onExpire` on timeout.
- **`applyTheme()`** in `QuizContext` — toggles `ion-palette-dark` class on `<html>` for Ionic's class-based dark mode.
- **`DEFAULT_CONFIG`** (`src/types/quiz.ts`) — 10 questions, any category, any difficulty, any type, 20s timer.

---

*Content was written from git history and direct code inspection. All entries reflect actual commits and code changes in this repository.*
