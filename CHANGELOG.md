# Changelog

All notable changes to QuizRush are documented here. This project follows
[Semantic Versioning](https://semver.org).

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
