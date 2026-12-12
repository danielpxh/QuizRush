import type { VercelRequest, VercelResponse } from '@vercel/node';

const API_BASE = process.env.VITE_API_BASE_URL ?? 'https://quizrush-api-i07f.onrender.com/api';
const APP_URL  = process.env.VITE_APP_URL ?? 'https://quizrushfast.vercel.app';

interface SharedResult {
  id: string;
  score: number;
  correctCount: number;
  total: number;
  bestStreak: number;
  totalTimeMs: number;
  categoryName: string;
  difficulty: string;
  mode: string;
  displayName: string | null;
  createdAt: string;
}

function medal(pct: number): string {
  if (pct === 100) return '🏆';
  if (pct >= 80)   return '🥇';
  if (pct >= 60)   return '🥈';
  if (pct >= 40)   return '🥉';
  return '📚';
}

function accuracy(correct: number, total: number): number {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}

function fmtTime(ms: number): string {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { id } = req.query;
  if (!id || typeof id !== 'string') {
    return res.status(400).send('Missing id');
  }

  let result: SharedResult;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let r: Response;
    try {
      r = await fetch(`${API_BASE}/scores/share/${id}`, {
        headers: { 'Accept': 'application/json' },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
    if (!r.ok) {
      return res.status(r.status).send(r.status === 404 ? 'Result not found' : 'API error');
    }
    result = await r.json() as SharedResult;
  } catch {
    return res.status(502).send('Could not reach QuizRush API');
  }

  const pct = accuracy(result.correctCount, result.total);
  const em  = medal(pct);
  const by  = result.displayName ? ` by ${result.displayName}` : '';
  const title = `${em} QuizRush — ${result.categoryName}${by}`;
  const description =
    `Score: ${result.score.toLocaleString()} · ` +
    `${result.correctCount}/${result.total} correct (${pct}%) · ` +
    `${capitalize(result.difficulty)} · ${fmtTime(result.totalTimeMs)}` +
    (result.bestStreak > 1 ? ` · 🔥 ${result.bestStreak} streak` : '');
  const shareUrl  = `${APP_URL}/share/${id}`;
  const appUrl    = `${APP_URL}/tabs/leaderboard`;
  const imageUrl  = `${APP_URL}/icon-512.png`;

  // Cache for 7 days on CDN, 1h stale-while-revalidate.
  res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=3600');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  return res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escHtml(title)}</title>

  <!-- Primary meta -->
  <meta name="description" content="${escHtml(description)}" />

  <!-- Open Graph (Facebook, Discord, WhatsApp, iMessage link previews) -->
  <meta property="og:type"        content="website" />
  <meta property="og:url"         content="${escHtml(shareUrl)}" />
  <meta property="og:title"       content="${escHtml(title)}" />
  <meta property="og:description" content="${escHtml(description)}" />
  <meta property="og:image"       content="${escHtml(imageUrl)}" />
  <meta property="og:image:alt"   content="QuizRush logo" />
  <meta property="og:site_name"   content="QuizRush" />

  <!-- Twitter / X card -->
  <meta name="twitter:card"        content="summary" />
  <meta name="twitter:title"       content="${escHtml(title)}" />
  <meta name="twitter:description" content="${escHtml(description)}" />
  <meta name="twitter:image"       content="${escHtml(imageUrl)}" />

  <!-- Redirect humans to the app after a short delay -->
  <meta http-equiv="refresh" content="2;url=${escHtml(appUrl)}" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
           background:#0f0f14; color:#fff; display:flex; align-items:center;
           justify-content:center; min-height:100vh; margin:0; text-align:center; }
    .card { max-width:420px; padding:32px 24px; }
    .emoji { font-size:4rem; }
    h1 { font-size:1.6rem; margin:12px 0 6px; }
    p { color:#999; font-size:0.95rem; margin:0 0 24px; }
    a { display:inline-block; background:#4f46e5; color:#fff; padding:12px 28px;
        border-radius:12px; text-decoration:none; font-weight:600; }
  </style>
</head>
<body>
  <div class="card">
    <div class="emoji">${em}</div>
    <h1>${escHtml(result.categoryName)}</h1>
    <p>${escHtml(description)}</p>
    <a href="${escHtml(appUrl)}">Open QuizRush ⚡</a>
  </div>
</body>
</html>`);
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
