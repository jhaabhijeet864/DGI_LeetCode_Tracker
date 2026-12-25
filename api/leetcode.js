/**
 * ⚡ Vercel Serverless Function: /api/leetcode
 * Server-side BFF proxy for LeetCode Official GraphQL API.
 * Eliminates browser CORS blocks on `recentAcSubmissionList` and third-party proxy cold starts,
 * while caching responses at the Vercel Edge for 15 minutes (`s-maxage=900`).
 */

const USERNAME_REGEX = /^[a-zA-Z0-9_-]{1,40}$/;
const UPSTREAM_TIMEOUT_MS = 6500;

export function isValidLeetCodeUsername(username) {
  return typeof username === 'string' && USERNAME_REGEX.test(username.trim());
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

const LEETCODE_GRAPHQL_QUERY = `
  query getUserProfile($username: String!, $limit: Int!) {
    matchedUser(username: $username) {
      username
      profile {
        ranking
        realName
        userAvatar
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
          submissions
        }
        totalSubmissionNum {
          difficulty
          count
          submissions
        }
      }
      userCalendar {
        streak
        totalActiveDays
        activeYears
      }
      submissionCalendar
    }
    userContestRanking(username: $username) {
      rating
      globalRanking
      attendedContestsCount
    }
    recentAcSubmissionList(username: $username, limit: $limit) {
      title
      titleSlug
      timestamp
    }
  }
`;

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const rawUsername = (req.query?.username || '').toString().trim();
  if (!isValidLeetCodeUsername(rawUsername)) {
    return res.status(400).json({ error: 'Invalid LeetCode username format' });
  }

  try {
    const gqlRes = await fetchWithTimeout('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Referer': 'https://leetcode.com',
        'User-Agent': 'DGI-LeetCode-Tracker/2.0'
      },
      body: JSON.stringify({
        query: LEETCODE_GRAPHQL_QUERY,
        variables: { username: rawUsername, limit: 25 }
      })
    });

    if (!gqlRes.ok) {
      return res.status(502).json({ error: 'Upstream LeetCode GraphQL unavailable' });
    }

    const payload = await gqlRes.json();
    const matchedUser = payload?.data?.matchedUser;
    if (!matchedUser) {
      const gqlErrors = Array.isArray(payload?.errors) ? payload.errors : [];
      const isNotFound = gqlErrors.length === 0 || gqlErrors.some(e => /not\s*exist|not\s*found/i.test(e?.message || ''));
      if (!isNotFound) {
        return res.status(502).json({ error: 'Upstream LeetCode GraphQL error' });
      }
      return res.status(404).json({ error: 'LeetCode user not found' });
    }

    const acNums = matchedUser.submitStatsGlobal?.acSubmissionNum || [];
    const totalNums = matchedUser.submitStatsGlobal?.totalSubmissionNum || [];
    const findCount = (diff) => acNums.find(x => x.difficulty === diff)?.count || 0;
    const totalSolved = findCount('All');
    const easySolved = findCount('Easy');
    const mediumSolved = findCount('Medium');
    const hardSolved = findCount('Hard');

    const acAllSubs = acNums.find(x => x.difficulty === 'All')?.submissions || 0;
    const totalAllSubs = totalNums.find(x => x.difficulty === 'All')?.submissions || 0;
    const acceptanceRate = totalAllSubs > 0
      ? Math.round((acAllSubs / totalAllSubs) * 1000) / 10
      : null;

    const recentSlugs = (payload?.data?.recentAcSubmissionList || [])
      .map(item => item?.titleSlug)
      .filter(Boolean);

    const isForceRefresh = req.query?.refresh === '1' || req.query?.refresh === 'true';
    res.setHeader(
      'Cache-Control',
      isForceRefresh ? 'no-store' : 'public, s-maxage=900, stale-while-revalidate=1800'
    );
    return res.status(200).json({
      status: 'success',
      source: 'serverless_leetcode_graphql',
      syncedAt: new Date().toISOString(),
      username: matchedUser.username,
      totalSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      acceptanceRate,
      ranking: matchedUser.profile?.ranking ?? null,
      contestRating: payload?.data?.userContestRanking?.rating ? Math.round(payload.data.userContestRanking.rating) : 0,
      streak: typeof matchedUser.userCalendar?.streak === 'number' ? matchedUser.userCalendar.streak : null,
      totalActiveDays: typeof matchedUser.userCalendar?.totalActiveDays === 'number' ? matchedUser.userCalendar.totalActiveDays : null,
      submissionCalendar: matchedUser.submissionCalendar || '{}',
      recentAcSlugs: recentSlugs,
      recentSubmissions: (payload?.data?.recentAcSubmissionList || []).slice(0, 8)
    });
  } catch (err) {
    const isTimeout = err?.name === 'AbortError';
    return res.status(isTimeout ? 504 : 500).json({
      error: isTimeout ? 'Upstream LeetCode request timed out' : 'Failed to fetch LeetCode profile data'
    });
  }
}
