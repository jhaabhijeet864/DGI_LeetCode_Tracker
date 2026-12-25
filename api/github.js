/**
 * ⚡ Vercel Serverless Function: /api/github
 * Server-side BFF proxy for GitHub User Profile, Top Repositories & Contribution Matrix.
 * Supports optional `GITHUB_TOKEN` environment variable (raising rate limit from 60/hr to 5,000/hr)
 * and caches responses at the Vercel Edge for 15 minutes (`s-maxage=900`).
 */

const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9-]{1,39}$/;
const UPSTREAM_TIMEOUT_MS = 6500;

export function isValidGitHubUsername(username) {
  return typeof username === 'string' && GITHUB_USERNAME_REGEX.test(username.trim());
}

async function fetchWithTimeout(url, options = {}, timeoutMs = UPSTREAM_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const rawUsername = (req.query?.username || '').toString().trim();
  if (!isValidGitHubUsername(rawUsername)) {
    return res.status(400).json({ error: 'Invalid GitHub username format' });
  }

  const headers = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'DGI-LeetCode-Tracker/2.0'
  };

  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }

  try {
    const [userSettled, reposSettled, contribSettled] = await Promise.allSettled([
      fetchWithTimeout(`https://api.github.com/users/${rawUsername}`, { headers }),
      fetchWithTimeout(`https://api.github.com/users/${rawUsername}/repos?sort=pushed&per_page=8`, { headers }),
      fetchWithTimeout(`https://github-contributions-api.jogruber.de/v4/${rawUsername}`)
    ]);

    // Ensure primary user profile succeeded before proceeding or caching
    if (userSettled.status === 'rejected') {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).json({ error: 'Upstream GitHub API unreachable' });
    }

    if (userSettled.status === 'fulfilled' && !userSettled.value.ok) {
      res.setHeader('Cache-Control', 'no-store');
      const upstreamStatus = userSettled.value.status;
      if (upstreamStatus === 404) {
        return res.status(404).json({ error: 'GitHub user not found' });
      }
      return res.status(upstreamStatus === 403 ? 429 : (upstreamStatus || 502)).json({
        error: `GitHub API error: ${upstreamStatus}`
      });
    }

    const userData = await userSettled.value.json();

    let reposData = [];
    if (reposSettled.status === 'fulfilled' && reposSettled.value.ok) {
      const parsedRepos = await reposSettled.value.json();
      if (Array.isArray(parsedRepos)) reposData = parsedRepos;
    }

    let contribData = null;
    if (contribSettled.status === 'fulfilled' && contribSettled.value.ok) {
      contribData = await contribSettled.value.json();
    }

    // Only cache successful user profile fetches (bypass shared edge cache when explicit refresh requested)
    const isForceRefresh = req.query?.refresh === '1' || req.query?.refresh === 'true';
    res.setHeader(
      'Cache-Control',
      isForceRefresh ? 'no-store' : 'public, s-maxage=900, stale-while-revalidate=1800'
    );
    return res.status(200).json({
      status: 'success',
      source: 'serverless_github_proxy',
      user: userData,
      repos: reposData,
      contributions: contribData
    });
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({ error: 'Failed to fetch GitHub profile data' });
  }
}
