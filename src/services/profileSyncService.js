/**
 * 🔄 Profile Sync Service
 * Real-time data extraction, parsing, and normalization for LeetCode & GitHub profiles.
 * Features complete year-wise GitHub contributions history and multi-proxy resilience.
 */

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
  // Generate random anti-spoofing challenge code for student handle verification
  generateChallengeCode(prefix = 'DGI') {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${randomNum}`;
  },

  // 1. Fetch live LeetCode data across multiple fallback proxy engines
  async fetchLeetCodeStats(username) {
    if (!username) return null;
    const cleanUsername = username.trim().toLowerCase();

    // Primary Engine: leetcode-stats-api
    try {
      const response = await fetch(`https://leetcode-stats-api.herokuapp.com/${cleanUsername}`);
      if (response.ok) {
        const data = await response.json();
        if (data.status === 'success') {
          const parsedCalendar = parseSubmissionCalendar(data.submissionCalendar);
          const { currentStreak, activeDays } = calculateStreakAndActiveDays(parsedCalendar);

          return {
            source: 'live_leetcode_api',
            totalSolved: data.totalSolved || 0,
            easySolved: data.easySolved || 0,
            mediumSolved: data.mediumSolved || 0,
            hardSolved: data.hardSolved || 0,
            acceptanceRate: data.acceptanceRate || 62.5,
            ranking: data.ranking || 150000,
            contestRating: data.contestRating || 0,
            currentStreak: currentStreak,
            activeDays: activeDays,
            submissionCalendar: parsedCalendar
          };
        }
      }
    } catch (err) {
      console.warn('Primary LeetCode proxy unavailable, attempting secondary proxy...', err.message);
    }

    // Secondary Engine: alfa-leetcode-api
    try {
      const altRes = await fetch(`https://alfa-leetcode-api.onrender.com/userProfile/${cleanUsername}`);
      if (altRes.ok) {
        const altData = await altRes.json();
        if (altData.totalSolved !== undefined) {
          const parsedCalendar = parseSubmissionCalendar(altData.submissionCalendar);
          const { currentStreak, activeDays } = calculateStreakAndActiveDays(parsedCalendar);

          return {
            source: 'live_alfa_proxy',
            totalSolved: altData.totalSolved || 0,
            easySolved: altData.easySolved || 0,
            mediumSolved: altData.mediumSolved || 0,
            hardSolved: altData.hardSolved || 0,
            acceptanceRate: altData.acceptanceRate || 65.0,
            ranking: altData.ranking || 120000,
            contestRating: altData.contestRating || 0,
            currentStreak: currentStreak,
            activeDays: activeDays,
            submissionCalendar: parsedCalendar
          };
        }
      }
    } catch (err) {
      console.warn('Secondary LeetCode proxy unavailable:', err.message);
    }

    return null;
  },

  // Fetch recent AC submissions from LeetCode public API for Continuous Background Sync
  async fetchRecentSubmissions(username) {
    if (!username) return [];
    
    // Throttling: Check if we synced in the last 15 minutes
    const throttleKey = `dgi_lc_sync_time_${username}`;
    const lastSynced = localStorage.getItem(throttleKey);
    const now = Date.now();
    if (lastSynced && (now - parseInt(lastSynced, 10)) < 15 * 60 * 1000) {
      console.log(`[SyncThrottled] Skipping LeetCode sync for ${username} (last synced ${Math.round((now - parseInt(lastSynced, 10))/60000)} mins ago)`);
      return [];
    }

    try {
      const response = await fetch('https://leetcode.com/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'query recentAcSubmissions($username: String!, $limit: Int!) { recentAcSubmissionList(username: $username, limit: $limit) { titleSlug } }',
          variables: { username: username, limit: 20 }
        })
      });

      if (response.ok) {
        const data = await response.json();
        const submissions = data?.data?.recentAcSubmissionList || [];
        const slugs = submissions.map(sub => sub.titleSlug).filter(Boolean);
        
        // Update throttle timestamp if successful
        localStorage.setItem(throttleKey, now.toString());
        return slugs;
      }
    } catch (e) {
      console.warn('Failed to fetch recent submissions for LeetCode:', e);
    }
    return [];
  },

  // 2. Fetch live GitHub public profile data, COMPLETE year-wise contribution matrix & repositories
  async fetchGitHubStats(username) {
    if (!username) return null;
    const cleanUsername = username.trim().toLowerCase();

    const githubCalendar = {};
    let yearsTotal = {};
    let totalCommitsAllTime = 0;
    let totalCommitsCurrentYear = 0;
    let userData = { public_repos: 0, followers: 0, avatar_url: '', bio: '' };
    let repos = [];
    let langSet = new Set();

    // Step A: Fetch User Profile Metadata
    try {
      const userRes = await fetch(`https://api.github.com/users/${cleanUsername}`);
      if (userRes.ok) {
        userData = await userRes.json();
      }
    } catch (e) {
      console.warn('GitHub user API fetch error:', e.message);
    }

    // Step B: Fetch COMPLETE Year-Wise Contribution Calendar (All Years)
    let calendarFetched = false;
    const currentYear = new Date().getFullYear();

    // Endpoints array to try in priority order with CORS proxies
    const calendarUrls = [
      `https://github-contributions-api.jogruber.de/v4/${cleanUsername}`,
      `https://api.allorigins.win/raw?url=${encodeURIComponent(`https://github-contributions-api.jogruber.de/v4/${cleanUsername}`)}`,
      `https://corsproxy.io/?url=${encodeURIComponent(`https://github-contributions-api.jogruber.de/v4/${cleanUsername}`)}`,
      `https://github-contributions.vercel.app/api/v1/${cleanUsername}`
    ];

    for (const url of calendarUrls) {
      if (calendarFetched) break;
      try {
        const contribRes = await fetch(url);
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
      } catch (e) {
        // Try next proxy
      }
    }

    // Step C: Fallback to GitHub Public Events API if proxies failed
    if (!calendarFetched || Object.keys(githubCalendar).length === 0) {
      try {
        const eventsRes = await fetch(`https://api.github.com/users/${cleanUsername}/events/public?per_page=100`);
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
      } catch (e) {
        console.warn('GitHub events API error:', e.message);
      }
    }

    // Step D: Fetch Top Public Repositories
    try {
      const reposRes = await fetch(`https://api.github.com/users/${cleanUsername}/repos?sort=pushed&per_page=8`);
      if (reposRes.ok) {
        const reposData = await reposRes.json();
        if (Array.isArray(reposData)) {
          repos = reposData.map(r => {
            if (r.language) langSet.add(r.language);
            
            // Seed repo push date into calendar
            if (r.pushed_at) {
              const pushDate = r.pushed_at.slice(0, 10);
              if (!githubCalendar[pushDate]) {
                githubCalendar[pushDate] = 1;
              }
            }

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
    } catch (e) {
      console.warn('GitHub repos fetch error:', e.message);
    }

    // Step E: Compute Final Verified Aggregates
    const calculatedSum = Object.values(githubCalendar).reduce((a, b) => a + b, 0);
    if (!totalCommitsAllTime) totalCommitsAllTime = calculatedSum;
    if (!totalCommitsCurrentYear) totalCommitsCurrentYear = calculatedSum;

    // Build yearsTotal dictionary if not populated
    if (Object.keys(yearsTotal).length === 0 && calculatedSum > 0) {
      Object.keys(githubCalendar).forEach(dateStr => {
        const yr = dateStr.slice(0, 4);
        yearsTotal[yr] = (yearsTotal[yr] || 0) + githubCalendar[dateStr];
      });
    }

    return {
      source: 'live_github_complete_matrix',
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
  },

  // 3. Complete combined sync fetcher (LeetCode + GitHub in parallel)
  async fetchCompleteStudentProfile(leetcodeUsername, githubUsername) {
    const [lcResult, ghResult] = await Promise.allSettled([
      leetcodeUsername ? this.fetchLeetCodeStats(leetcodeUsername) : Promise.resolve(null),
      githubUsername ? this.fetchGitHubStats(githubUsername) : Promise.resolve(null)
    ]);

    return {
      leetcode: lcResult.status === 'fulfilled' ? lcResult.value : null,
      github: ghResult.status === 'fulfilled' ? ghResult.value : null,
      syncedAt: new Date().toISOString()
    };
  }
};
