# Project Roadmap: Milestone v2.0 — Institutional Scale, Performance & CI/CD

## Milestone v1.0 (Completed)
- [x] Phase 1–5 MVP: CSV build pipeline, Dark/Cream UI, Company Explorer, Problem Table, Personal Tracker.

---

## Milestone v2.0 (Active)

### Phase 1: Repo Hygiene, Security & CI/CD + Gemini PR Review Agent
- [ ] Untrack `supabase/.temp/`, `supabase/.branches/`, `scratch/`; update `.gitignore`.
- [ ] Scrub plaintext passwords from `README.md` and update clone URL.
- [ ] Remove hardcoded JWT/password fallbacks where unsafe and enforce strict input/session handling.
- [ ] Upgrade `.github/workflows/ci-checks.yml` (`push` + `pull_request`, full test suite + build).
- [ ] Add `.github/labeler.yml` and fix permissions in `pr-labeler.yml` & `issue-labeler.yml`.
- [ ] Upgrade `.github/workflows/pr-review-agent.yml` with Google Gemini (`GEMINI_API_KEY`) AI PR diff analysis + automated test/build status reporting.

### Phase 2: Data Pipeline Compression, Caching & Storage Fixes
- [ ] Enhance `scripts/build-data.mjs` to emit normalized `public/data/problems-compact.json` (~85% smaller) alongside `problems.json`, and remove duplicate `src/data/problems.json`.
- [ ] Add `src/services/problemsLoaderService.js` with IndexedDB caching + compact-to-full hydration.
- [ ] Add loading state (`isLoadingProblems`) in `src/App.jsx`, `CompanyDetailView.jsx`, and `MyTrackerView.jsx`.
- [ ] Scope `useUserTracker.js` storage keys per user ID, record real daily solve history, and sync solved counts to academic metrics.
- [ ] Add client-side `<canvas>` avatar compression in `ProfileView.jsx` and replace native `alert()`/`confirm()` with in-app UI feedback.
- [ ] Remove synthetic date loop in `ActivityHeatmap.jsx` and merge real local solve history with synced LeetCode calendar.

### Phase 3: Supabase Cohort Schema, Auth & Organization Sign-Up Unlock
- [ ] Create `supabase/migrations/20261220_institutional_v2_sync.sql` with updated role checks, RLS policies for student self-registration & metrics upsert, faculty read/evaluate access, and `on_auth_user_created` trigger.
- [ ] Update `AuthContext.jsx`, `AuthModal.jsx`, and `InstitutionalRouteGate.jsx` to unlock **Institutional Student & Faculty Sign-Up** with Roll Number, Batch, Department, and LeetCode/GitHub handles.
- [ ] Remove simulated OTP password-reset bypass in `AuthContext.jsx`.

### Phase 4: Serverless LeetCode & GitHub Sync Proxy & Rate-Limit Shield
- [ ] Create `api/leetcode.js` Vercel Serverless Function querying LeetCode GraphQL (`matchedUser`, `userContestRanking`, `recentAcSubmissionList`, `userProfileCalendar`).
- [ ] Create `api/github.js` Vercel Serverless Function fetching GitHub profile, repos, and contribution calendar with optional `GITHUB_TOKEN` auth and cache headers.
- [ ] Update `src/services/profileSyncService.js` to use `/api/leetcode` and `/api/github` first with graceful multi-proxy fallbacks and TTL caching.

### Phase 5: H.O.D. & Faculty Live Cohort Dashboard, Assignments & CSV Export
- [ ] Upgrade `src/services/academicDataService.js` with full Supabase cloud persistence (`fetchCohortFromSupabase`, `upsertStudentProfileToSupabase`, `syncBatchProfiles`, `createAssignmentInSupabase`, `saveEvaluationInSupabase`).
- [ ] Restore full portal navigation tabs (`Executive Analytics`, `Faculty Cohort & Assignments`, `Student Portal`, `Sign Out`, Theme Toggle) in `InstitutionalPortalLayout.jsx`.
- [ ] Add **Sync Cohort Live Data** and **Export Cohort CSV** buttons to `HODExecutiveView.jsx` and `FacultyCohortView.jsx`, and connect `StudentPortalView.jsx` to the logged-in student's real profile & solved set.
- [ ] Expand automated test suites (`scripts/tests/`) to verify all v2.0 features end-to-end.
