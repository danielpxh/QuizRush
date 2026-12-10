# Changelog

All notable changes to QuizRush are documented here. This project follows
[Semantic Versioning](https://semver.org).

## [1.2.0] - 2026-12-10

Online play: the app can now talk to the QuizRush API.

### Added

- **Backend API** (`server/`) — a NestJS 11 + TypeORM + PostgreSQL service with
  JWT auth (register/login/me), score submission with server-side integrity
  checks, and a global/weekly leaderboard. 21 tests (12 unit + 9 e2e).
- **Accounts** — a sign-in / create-account screen reachable from Settings.
- **Leaderboard tab** — global and weekly rankings; your own row is highlighted.
- **Offline-first cloud sync** — finished quizzes are pushed to the backend when
  signed in; a failed sync is non-fatal and local storage stays the source of
  truth.
- **Feature flag** — all online features are gated behind `VITE_API_BASE_URL`.
  Unset it and the app runs exactly as the fully-local v1.1.0.

### Changed

- Added a `src/services/backend.ts` API client and an `AuthProvider` context.
- Tests now live under `tests/` (client) and `server/test/` (backend); the two
  runners are scoped so neither sweeps in the other.

## [1.1.0] - 2026-12-09

Reliability, replay value, and a real test suite.

### Added

- **Daily Challenge** — a seeded quiz (same category/difficulty for everyone on
  a given calendar day) with a consecutive-day streak counter, surfaced as a
  card on Home.
- **Practice mode** — re-quiz the questions you previously missed, pulled from
  history, reshuffled and untimed. Practice runs don't affect stats.
- **Category stats** — per-category games, best score, and accuracy on the
  History screen.
- **Share results** — share your score via the native share sheet (Capacitor
  Share), the Web Share API, or a clipboard fallback.
- **Pause / resume** — a manual pause button plus automatic pause when the app
  is backgrounded; paused time is excluded from per-question scoring.
- **Unit test suite** — 47 tests covering scoring, achievements, the API layer
  (caching, token retry, rate-limit backoff, offline fallback), practice,
  category stats, daily seeding/streaks, and share text. Added a `test` script.

### Changed

- **Question caching + prefetch** — fetched questions are pooled and the next
  batch is warmed in the background, so "Play again" and quick restarts are
  instant and resilient to the Open Trivia DB rate limit.
- **Rate-limit handling** — HTTP 429 / response-code 5 now trigger a short
  backoff and retry before falling back to the offline bank.
- Question IDs use a monotonic counter to avoid same-millisecond collisions.

## [1.0.0] - 2026-12-09

First full release. QuizRush grew from the default Ionic starter into a complete
trivia quiz app built on Ionic React + Capacitor.

### Added

- **Quiz configuration** — choose category, difficulty, question count,
  multiple-choice or true/false, and a per-question timer (or no timer).
- **Timed gameplay** — per-question countdown with answer reveal, live score,
  and streak tracking.
- **Scoring** — points scale with difficulty, answer speed, and consecutive
  correct answers (streak bonus).
- **Results screen** — final score, accuracy, best streak, total time, and a
  per-question review.
- **History & stats** — best score, games played, overall accuracy, and the last
  50 games persisted on-device via Capacitor Preferences.
- **Achievements** — 8 unlockable badges (first game, flawless run, 5/10 streaks,
  high score, dedication, century of correct answers, category explorer).
- **Sound effects** — answer, wrong, and finish cues synthesized with the Web
  Audio API (no audio assets shipped), toggleable in Settings.
- **Haptic feedback** — success/error vibration on each answer via Capacitor
  Haptics, toggleable in Settings.
- **Settings** — light / dark / system theme plus haptics and sound toggles,
  stored locally.
- **No-repeat questions** — Open Trivia DB session token with automatic reset and
  re-request handling.
- **Offline fallback** — a local question bank keeps the game playable without a
  network connection.

### Changed

- Rebranded from the Ionic starter: new theme colors, app title, and Capacitor
  `appId` (`io.quizrush.app`).
- Pages are code-split with `React.lazy` so each route loads its own chunk.

### Removed

- Default starter scaffolding (Tab1–Tab3 pages and the ExploreContainer
  component).
