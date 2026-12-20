# Phase 4 Plan: Serverless LeetCode & GitHub Sync Proxy & Rate-Limit Shield

## Objective
Eliminate browser CORS failures on LeetCode GraphQL (`recentAcSubmissionList` and profile stats) and prevent GitHub API `403 Rate Limit Exceeded` errors on shared college Wi-Fi by adding Vercel Serverless Functions (`api/leetcode.js`, `api/github.js`) with input validation, caching headers, and multi-tier fallback in `profileSyncService.js`.

## Tasks
1. **Vercel Serverless LeetCode Proxy (`api/leetcode.js`)**:
   - Accept `GET /api/leetcode?username=<handle>` with strict allow-list validation on `username` (`/^[a-zA-Z0-9_-]{1,40}$/`).
   - Query `https://leetcode.com/graphql` server-side for:
     - `matchedUser` (`submitStatsGlobal.acSubmissionNum`, `profile.ranking`, `submissionCalendar`)
     - `userContestRanking` (`rating`)
     - `recentAcSubmissionList` (last 25 accepted problem slugs)
   - Set `Cache-Control: public, s-maxage=900, stale-while-revalidate=1800` (15-minute edge cache) and strict security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`).
2. **Vercel Serverless GitHub Proxy (`api/github.js`)**:
   - Accept `GET /api/github?username=<handle>` with strict allow-list validation (`/^[a-zA-Z0-9-]{1,39}$/`).
   - Fetch user metadata, top repositories, and year-wise contribution matrix server-side (using `process.env.GITHUB_TOKEN` if provided for 5,000 req/hr, plus `jogruber` contributions API) and return normalized JSON with 15-minute edge caching (`s-maxage=900`).
3. **Upgrade `src/services/profileSyncService.js`**:
   - Try `/api/leetcode?username=...` and `/api/github?username=...` first (when running in browser on Vercel/dev), falling back seamlessly to `leetcode-stats-api` / `alfa-leetcode-api` / `jogruber` when offline or on static-only hosts.
   - Add in-memory + `localStorage` TTL cache (15 minutes per handle) so navigating between H.O.D., Faculty, and Student Inspector views never spams external APIs.

## Verification Plan
- Unit-test `api/leetcode.js`, `api/github.js` input validation and `profileSyncService.js` caching & fallback behavior in `scripts/tests/`.
- **Automated Security Check**:
  - Verify strict username regex validation (preventing SSRF/path injection), HTTP method allow-listing (`GET` only), and no hardcoded secrets in `api/leetcode.js` and `api/github.js`.
