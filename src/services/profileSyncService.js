/**
 * 🔄 Profile Sync Service
 * Real-time data extraction, parsing, TTL caching, and normalization for LeetCode & GitHub profiles.
 * Uses same-origin serverless proxies (`/api/leetcode`, `/api/github`) first to avoid CORS and rate limits,
 * with automatic multi-proxy fallback and 15-minute client cache.
 */

const SYNC_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const CLIENT_FETCH_TIMEOUT_MS = 7000;

async function fetchWithTimeout(url, options = {}, timeoutMs = CLIENT_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function readSyncCache(key) {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.ts && (Date.now() - parsed.ts) < SYNC_CACHE_TTL_MS && parsed.data) {
      return { ...parsed.data, fromCache: true, cachedAt: new Date(parsed.ts).toISOString() };
    }
  } catch (e) {}
  return null;
}

function writeSyncCache(key, data) {
  try {
    if (typeof localStorage === 'undefined' || !data) return;
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch (e) {}
}

// Helper to convert LeetCode's Unix timestamp calendar into YYYY-MM-DD map
export function parseSubmissionCalendar(rawCalendar) {
  const parsed = {};
  if (!rawCalendar) return parsed;

  let calendarObj = rawCalendar;
  if (typeof rawCalendar === 'string') {
    try {
      calendarObj = JSON.parse(rawCalendar);
    } catch (e) {
      calendarObj = {};
    }
  }

  for (const [timestampKey, count] of Object.entries(calendarObj)) {
    const tsNum = parseInt(timestampKey, 10);
    if (!isNaN(tsNum) && tsNum > 100000000) {
      const date = new Date(tsNum * 1000);
      const dateStr = date.toISOString().slice(0, 10);
      parsed[dateStr] = (parsed[dateStr] || 0) + Number(count);
    } else if (timestampKey.match(/^\d{4}-\d{2}-\d{2}$/)) {
      parsed[timestampKey] = Number(count);
    }
  }
  return parsed;
}

// Calculate continuous daily streak and active days from any calendar map (LeetCode or GitHub)
export function calculateStreakAndActiveDays(calendarMap) {
  if (!calendarMap || typeof calendarMap !== 'object') {
    return { currentStreak: 0, activeDays: 0 };
  }
  const today = new Date();
  let currentStreak = 0;
  let activeDays = 0;

  activeDays = Object.values(calendarMap).filter(c => c > 0).length;

  let streakIter = new Date(today);
  const todayStr = streakIter.toISOString().slice(0, 10);

  if (!calendarMap[todayStr] || calendarMap[todayStr] === 0) {
    streakIter.setDate(streakIter.getDate() - 1);
  }

  while (true) {
    const dStr = streakIter.toISOString().slice(0, 10);
    if (calendarMap[dStr] > 0) {
      currentStreak++;
      streakIter.setDate(streakIter.getDate() - 1);
    } else {
      break;
    }
  }

  return { currentStreak, activeDays };
}

export const profileSyncService = {
  // Generate anti-spoofing challenge code for student handle verification
  generateChallengeCode(prefix = 'DGI') {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${randomNum}`;
  },

  // 1. Fetch live LeetCode data across serverless BFF + fallback proxy engines
  async fetchLeetCodeStats(username, options = {}) {
    if (!username) return null;
    const cleanUsername = username.trim().replace(/^https?:\/\/(www\.)?leetcode\.com\/(u\/)?/i, '').replace(/\/$/, '').toLowerCase();
    if (!cleanUsername) return null;

    const cacheKey = `dgi_sync_cache_lc_${cleanUsername}`;
    if (!options.forceRefresh) {
      const cached = readSyncCache(cacheKey);
      if (cached) return cached;
    }

    // Engine 0: Same-origin Serverless BFF (/api/leetcode)
    if (typeof window !== 'undefined' && window.location) {
      try {
        const refreshParam = options.forceRefresh ? '&refresh=1' : '';
        const bffRes = await fetchWithTimeout(`/api/leetcode?username=${encodeURIComponent(cleanUsername)}${refreshParam}`);
        if (bffRes.ok) {
          const bffData = await bffRes.json();
          if (bffData && bffData.status === 'success') {
            const parsedCalendar = parseSubmissionCalendar(bffData.submissionCalendar);
            const { currentStreak, activeDays } = calculateStreakAndActiveDays(parsedCalendar);
            const normalized = {
              source: bffData.source || 'serverless_leetcode_graphql',
              syncedAt: bffData.syncedAt || new Date().toISOString(),
              fromCache: false,
              totalSolved: bffData.totalSolved || 0,
              easySolved: bffData.easySolved || 0,
              mediumSolved: bffData.mediumSolved || 0,
              hardSolved: bffData.hardSolved || 0,
              acceptanceRate: bffData.acceptanceRate ?? null,
              ranking: bffData.ranking ?? null,
              contestRating: bffData.contestRating || 0,
              currentStreak: typeof bffData.streak === 'number' ? bffData.streak : currentStreak,
              activeDays: typeof bffData.totalActiveDays === 'number' ? bffData.totalActiveDays : activeDays,
              submissionCalendar: parsedCalendar,
              recentAcSlugs: Array.isArray(bffData.recentAcSlugs) ? bffData.recentAcSlugs : [],
              recentSubmissions: Array.isArray(bffData.recentSubmissions) ? bffData.recentSubmissions : []
            };
            writeSyncCache(cacheKey, normalized);
            return normalized;
          }
        }
      } catch (e) {
        // Fallback to public proxies when running without serverless routes
      }
    }

    // Primary Fallback Engine: leetcode-stats-api
    try {
      const response = await fetchWithTimeout(`https://leetcode-stats-api.herokuapp.com/${encodeURIComponent(cleanUsername)}`);
      if (response.ok) {
        const data = await response.json();
        if (data.status === 'success') {
          const parsedCalendar = parseSubmissionCalendar(data.submissionCalendar);
          const { currentStreak, activeDays } = calculateStreakAndActiveDays(parsedCalendar);

          const normalized = {
            source: 'live_leetcode_api',
            syncedAt: new Date().toISOString(),
            fromCache: false,
            totalSolved: data.totalSolved || 0,
            easySolved: data.easySolved || 0,
            mediumSolved: data.mediumSolved || 0,
            hardSolved: data.hardSolved || 0,
            acceptanceRate: data.acceptanceRate ?? null,
            ranking: data.ranking ?? null,
            contestRating: data.contestRating || 0,
            currentStreak,
            activeDays,
            submissionCalendar: parsedCalendar,
            recentAcSlugs: []
          };
          writeSyncCache(cacheKey, normalized);
          return normalized;
        }
      }
    } catch (err) {}

    // Secondary Fallback Engine: alfa-leetcode-api
    try {
      const altRes = await fetchWithTimeout(`https://alfa-leetcode-api.onrender.com/userProfile/${encodeURIComponent(cleanUsername)}`);
      if (altRes.ok) {
        const altData = await altRes.json();
        if (altData.totalSolved !== undefined) {
          const parsedCalendar = parseSubmissionCalendar(altData.submissionCalendar);
          const { currentStreak, activeDays } = calculateStreakAndActiveDays(parsedCalendar);

          const normalized = {
            source: 'live_alfa_proxy',
            syncedAt: new Date().toISOString(),
            fromCache: false,
            totalSolved: altData.totalSolved || 0,
            easySolved: altData.easySolved || 0,
            mediumSolved: altData.mediumSolved || 0,
            hardSolved: altData.hardSolved || 0,
            acceptanceRate: altData.acceptanceRate ?? null,
            ranking: altData.ranking ?? null,
            contestRating: altData.contestRating || 0,
            currentStreak,
            activeDays,
            submissionCalendar: parsedCalendar,
            recentAcSlugs: []
          };
          writeSyncCache(cacheKey, normalized);
          return normalized;
        }
      }
    } catch (err) {}

    return null;
  },

  // Fetch recent AC submissions from Serverless BFF (or public proxy fallback) for Continuous Background Sync
  async fetchRecentSubmissions(username) {
    if (!username) return [];
    const cleanUsername = username.trim().replace(/^https?:\/\/(www\.)?leetcode\.com\/(u\/)?/i, '').replace(/\/$/, '').toLowerCase();
    if (!cleanUsername) return [];

    // Throttling: Check if we synced in the last 15 minutes
    const throttleKey = `dgi_lc_sync_time_${cleanUsername}`;
    const lastSynced = typeof localStorage !== 'undefined' ? localStorage.getItem(throttleKey) : null;
    const now = Date.now();
    if (lastSynced && (now - parseInt(lastSynced, 10)) < SYNC_CACHE_TTL_MS) {
      return [];
    }

    // 1. Try serverless BFF first (avoids browser CORS error on leetcode.com/graphql)
    try {
      const stats = await this.fetchLeetCodeStats(cleanUsername);
      if (stats && Array.isArray(stats.recentAcSlugs) && stats.recentAcSlugs.length > 0) {
        if (typeof localStorage !== 'undefined') localStorage.setItem(throttleKey, now.toString());
        return stats.recentAcSlugs;
      }
    } catch (e) {}

    // 2. Fallback to alfa-leetcode-api acSubmission endpoint (CORS-enabled GET)
    try {
      const res = await fetchWithTimeout(`https://alfa-leetcode-api.onrender.com/${encodeURIComponent(cleanUsername)}/acSubmission?limit=20`);
      if (res.ok) {
        const data = await res.json();
        const submissions = data?.submission || [];
        const slugs = submissions.map(sub => sub.titleSlug).filter(Boolean);
        if (slugs.length > 0 && typeof localStorage !== 'undefined') {
          localStorage.setItem(throttleKey, now.toString());
        }
        return slugs;
      }
    } catch (e) {}

    return [];
  },

  // 2. Fetch live GitHub public profile data, COMPLETE year-wise contribution matrix & repositories
  async fetchGitHubStats(username, options = {}) {
    if (!username) return null;
    const cleanUsername = username.trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/$/, '').toLowerCase();
    if (!cleanUsername) return null;

    const cacheKey = `dgi_sync_cache_gh_${cleanUsername}`;
    if (!options.forceRefresh) {
      const cached = readSyncCache(cacheKey);
      if (cached) return cached;
    }

    const githubCalendar = {};
    let yearsTotal = {};
    let totalCommitsAllTime = 0;
    let totalCommitsCurrentYear = 0;
    let userData = { public_repos: 0, followers: 0, avatar_url: '', bio: '' };
    let repos = [];
    let langSet = new Set();
    let calendarFetched = false;
    const currentYear = new Date().getFullYear();

    // Step 0: Try Same-Origin Serverless BFF (/api/github) to avoid 60/hr IP rate limits
    if (typeof window !== 'undefined' && window.location) {
      try {
        const refreshParam = options.forceRefresh ? '&refresh=1' : '';
        const bffRes = await fetchWithTimeout(`/api/github?username=${encodeURIComponent(cleanUsername)}${refreshParam}`);
        if (bffRes.ok) {
          const bffData = await bffRes.json();
          if (bffData && bffData.status === 'success') {
            if (bffData.user) userData = bffData.user;
            if (bffData.contributions && Array.isArray(bffData.contributions.contributions)) {
              bffData.contributions.contributions.forEach(item => {
                if (item.date && item.count > 0) {
                  githubCalendar[item.date] = Number(item.count);
                }
              });
              if (bffData.contributions.total && typeof bffData.contributions.total === 'object') {
                yearsTotal = { ...bffData.contributions.total };
                totalCommitsAllTime = Object.entries(bffData.contributions.total)
                  .filter(([k]) => k !== 'lastYear')
                  .reduce((sum, [, val]) => sum + Number(val || 0), 0);
                totalCommitsCurrentYear =
                  Number(bffData.contributions.total[String(currentYear)]) ||
                  Number(bffData.contributions.total.lastYear) ||
                  totalCommitsAllTime;
              }
              calendarFetched = true;
            }
            if (Array.isArray(bffData.repos)) {
              repos = bffData.repos.map(r => {
                if (r.language) langSet.add(r.language);
                return {
                  name: r.name,
                  description: r.description || 'Public GitHub software project',
                  stars: r.stargazers_count || 0,
                  forks: r.forks_count || 0,
                  lang: r.language || 'Code',
                  url: r.html_url || `https://github.com/${cleanUsername}/${r.name}`,
                  updatedAt: r.pushed_at ? new Date(r.pushed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently'
                };
              });
            }
          }
        }
      } catch (e) {}
    }

    // Step A: Fetch User Profile Metadata directly if BFF was not used
    if (!userData.avatar_url && userData.public_repos === 0) {
      try {
        const userRes = await fetchWithTimeout(`https://api.github.com/users/${encodeURIComponent(cleanUsername)}`);
        if (userRes.ok) {
          userData = await userRes.json();
        }
      } catch (e) {}
    }

    // Step B: Fetch COMPLETE Year-Wise Contribution Calendar (Direct CORS-enabled APIs only — no third-party CORS proxies)
    const calendarUrls = [
      `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(cleanUsername)}`,
      `https://github-contributions.vercel.app/api/v1/${encodeURIComponent(cleanUsername)}`
    ];

    for (const url of calendarUrls) {
      if (calendarFetched) break;
      try {
        const contribRes = await fetchWithTimeout(url);
        if (contribRes.ok) {
          const contribData = await contribRes.json();
          if (contribData.contributions && Array.isArray(contribData.contributions)) {
            contribData.contributions.forEach(item => {
              if (item.date && item.count > 0) {
                githubCalendar[item.date] = Number(item.count);
              }
            });

            if (contribData.total && typeof contribData.total === 'object') {
              yearsTotal = { ...contribData.total };
              totalCommitsAllTime = Object.entries(contribData.total)
                .filter(([k]) => k !== 'lastYear')
                .reduce((sum, [, val]) => sum + Number(val || 0), 0);

              totalCommitsCurrentYear = Number(contribData.total[String(currentYear)]) ||
                                       Number(contribData.total.lastYear) ||
                                       totalCommitsAllTime;
            }

            calendarFetched = true;
          }
        }
      } catch (e) {}
    }

    // Step C: Fallback to GitHub Public Events API if contribution APIs failed
    if (!calendarFetched || Object.keys(githubCalendar).length === 0) {
      try {
        const eventsRes = await fetchWithTimeout(`https://api.github.com/users/${encodeURIComponent(cleanUsername)}/events/public?per_page=100`);
        if (eventsRes.ok) {
          const eventsData = await eventsRes.json();
          if (Array.isArray(eventsData)) {
            eventsData.forEach(event => {
              if (event.created_at) {
                const dateStr = event.created_at.slice(0, 10);
                let count = 1;
                if (event.type === 'PushEvent' && event.payload && Array.isArray(event.payload.commits)) {
                  count = Math.max(1, event.payload.commits.length);
                }
                githubCalendar[dateStr] = (githubCalendar[dateStr] || 0) + count;
                totalCommitsCurrentYear += count;
              }
            });
          }
        }
      } catch (e) {}
    }

    // Step D: Fetch Top Public Repositories if not populated via BFF
    if (repos.length === 0) {
      try {
        const reposRes = await fetchWithTimeout(`https://api.github.com/users/${encodeURIComponent(cleanUsername)}/repos?sort=pushed&per_page=8`);
        if (reposRes.ok) {
          const reposData = await reposRes.json();
          if (Array.isArray(reposData)) {
            repos = reposData.map(r => {
              if (r.language) langSet.add(r.language);

              return {
                name: r.name,
                description: r.description || 'Public GitHub software project',
                stars: r.stargazers_count || 0,
                forks: r.forks_count || 0,
                lang: r.language || 'Code',
                url: r.html_url || `https://github.com/${cleanUsername}/${r.name}`,
                updatedAt: r.pushed_at ? new Date(r.pushed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently'
              };
            });
          }
        }
      } catch (e) {}
    }

    // Step E: Compute Final Verified Aggregates
    const calculatedSum = Object.values(githubCalendar).reduce((a, b) => a + b, 0);
    if (!totalCommitsAllTime) totalCommitsAllTime = calculatedSum;
    if (!totalCommitsCurrentYear) totalCommitsCurrentYear = calculatedSum;

    if (Object.keys(yearsTotal).length === 0 && calculatedSum > 0) {
      Object.keys(githubCalendar).forEach(dateStr => {
        const yr = dateStr.slice(0, 4);
        yearsTotal[yr] = (yearsTotal[yr] || 0) + githubCalendar[dateStr];
      });
    }

    const result = {
      source: calendarFetched ? 'live_github_complete_matrix' : 'github_public_events_estimate',
      syncedAt: new Date().toISOString(),
      fromCache: false,
      publicRepos: userData.public_repos || repos.length,
      followers: userData.followers || 0,
      avatarUrl: userData.avatar_url || '',
      bio: userData.bio || '',
      githubCalendar: githubCalendar,
      githubYearsTotal: yearsTotal,
      githubCommitsAllTime: totalCommitsAllTime,
      githubCommitsYear: totalCommitsCurrentYear,
      topLanguages: Array.from(langSet).slice(0, 6),
      recentRepositories: repos
    };

    if (userData.avatar_url || repos.length > 0 || Object.keys(githubCalendar).length > 0) {
      writeSyncCache(cacheKey, result);
    }
    return result;
  },

  // 3. Complete combined sync fetcher (LeetCode + GitHub in parallel)
  async fetchCompleteStudentProfile(leetcodeUsername, githubUsername, options = {}) {
    const [lcResult, ghResult] = await Promise.allSettled([
      leetcodeUsername ? this.fetchLeetCodeStats(leetcodeUsername, options) : Promise.resolve(null),
      githubUsername ? this.fetchGitHubStats(githubUsername, options) : Promise.resolve(null)
    ]);

    return {
      leetcode: lcResult.status === 'fulfilled' ? lcResult.value : null,
      github: ghResult.status === 'fulfilled' ? ghResult.value : null,
      syncedAt: new Date().toISOString()
    };
  }
};
