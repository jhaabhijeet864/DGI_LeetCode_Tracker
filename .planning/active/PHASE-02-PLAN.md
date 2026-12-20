# Phase 2 Plan: Data Pipeline Normalization, IndexedDB Caching & Storage Resilience

## Objective
Eliminate the 8.37 MB blocking payload bottleneck via normalized compact data generation and IndexedDB caching, add loading states while data hydrates, isolate user tracker keys per user to prevent cross-account leaks, compress uploaded avatars via `<canvas>`, and track real daily solve history in `ActivityHeatmap`.

## Tasks
1. **Normalized Compact Data Output in `scripts/build-data.mjs`**:
   - Generate `public/data/problems-compact.json` containing:
     - `problems`: dictionary of unique problems `{ [id]: [title, difficultyCode, acceptanceRate, linkSlugOrUrl, topicIndices[]] }`
     - `topics`: array of unique topic strings
     - `companies`: `{ [companyId]: { [period]: [[problemId, freq], ...] } }`
   - Keep `public/data/problems.json` for backward compatibility with existing node tests, and delete duplicate `src/data/problems.json`.
2. **Client Hydration & IndexedDB Cache (`src/services/problemsLoaderService.js`)**:
   - Create `problemsLoaderService.js` that checks IndexedDB (`dgi_problems_cache_v2`) first, fetches `./data/problems-compact.json` (falling back to `./data/problems.json`), hydrates the full `problemsMap` object in $<30\text{ms}$, and caches it in IndexedDB.
3. **Loading Skeletons (`src/App.jsx`, `src/components/CompanyDetailView.jsx`, `src/components/MyTrackerView.jsx`)**:
   - Track `isLoadingProblems` in `App.jsx` and render smooth loading skeletons instead of empty states (`0 / 0 Solved`) while hydrating.
4. **Per-User Tracker Storage & Real Daily Solve History (`src/hooks/useUserTracker.js`, `src/components/ActivityHeatmap.jsx`)**:
   - Scope `localStorage` keys by active user ID (`dgi_solved_${userId}`, `dgi_bookmarks_${userId}`, `dgi_activity_${userId}`) while migrating existing guest/local data cleanly.
   - Record real `YYYY-MM-DD` solve counts on `toggleSolved` and merge with synced LeetCode `submissionCalendar` in `ActivityHeatmap.jsx` (removing the synthetic past-dates loop).
5. **Client-Side Avatar Compression & Safe Modals (`src/components/ProfileView.jsx`)**:
   - Resize and compress uploaded avatars to $160\times160$ JPEG ($<25\text{ KB}$) via HTML5 `<canvas>` before saving to `localStorage` and Supabase.
   - Replace native `window.confirm()` / `alert()` calls with non-blocking UI confirmation states / toast messages per `mandatory-secure-web-skills`.

## Verification Plan
- Run `npm run build:data` and verify `public/data/problems-compact.json` size is $<1.5\text{ MB}$ (from $8.37\text{ MB}$) and hydrates to identical problem counts for all 470 companies.
- Add unit tests in `scripts/tests/` verifying compact hydration, user-scoped tracker isolation, and real activity history tracking.
- **Automated Security Check**:
  - Validate file upload type/size checks and `<canvas>` re-encoding in `ProfileView.jsx`, plus elimination of `alert()`/`confirm()`.
