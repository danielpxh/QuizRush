import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Vercel cron function — runs every 5 minutes and pings the Railway backend
 * health endpoint to prevent it from sleeping on the free tier.
 * Configured in vercel.json under "crons".
 */
export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const backendUrl =
    process.env.VITE_API_BASE_URL ?? 'https://quizrush-production-03f8aaf8.up.railway.app/api';

  const healthUrl = backendUrl.replace(/\/api\/?$/, '/api/health');

  try {
    const r = await fetch(healthUrl, {
      method: 'GET',
      signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined,
    });
    const body = await r.text();
    return res.status(200).json({ pinged: healthUrl, status: r.status, body });
  } catch (err) {
    return res.status(502).json({ pinged: healthUrl, error: String(err) });
  }
}
