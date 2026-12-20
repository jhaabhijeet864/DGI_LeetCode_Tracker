# Project Requirements: Milestone v2.0 — Institutional Scale, Performance & CI/CD

## Functional Requirements (FR)

### Phase 1: Repo Hygiene, Security & CI/CD Automation
- **FR-20**: Repository MUST untrack `supabase/.temp/`, `supabase/.branches/`, and `scratch/`, and exclude generated `.docx`/`.pdf` artifacts in `.gitignore`.
- **FR-21**: Plaintext institutional passwords MUST be removed from `README.md` and replaced with secure environment/Supabase Auth documentation.
- **FR-22**: `.github/workflows/ci-checks.yml` MUST trigger on both `push` (`master`, `main`) and `pull_request`, executing `npm run build:data`, all automated tests (`npm test`), and `vite build`.
- **FR-23**: `.github/labeler.yml` MUST exist and configure path rules for `actions/labeler@v5` with explicit `pull-requests: write` permissions.
- **FR-24**: `.github/workflows/pr-review-agent.yml` MUST execute tests/build and call Google Gemini API (`GEMINI_API_KEY`) on the PR diff to post/update a structured code review comment.

### Phase 2: Data Pipeline Compression, Caching & Storage Isolation
- **FR-25**: `scripts/build-data.mjs` MUST generate a normalized compact problem payload (`public/data/problems-compact.json`) alongside backward-compatible hydration so client transfer size is reduced by $>75\%$ while preserving the `problemsMap[companyId][period]` runtime shape.
- **FR-26**: Client app MUST cache hydrated problem data in IndexedDB (keyed by build version) and render loading skeletons while `problemsData` is hydrating.
- **FR-27**: `useUserTracker` MUST scope `localStorage` keys per authenticated user ID (`dgi_solved_<userId>`, `dgi_bookmarks_<userId>`) and purge user state on logout so solved problems never leak across accounts on shared machines.
- **FR-28**: Uploaded profile avatars MUST be resized and compressed client-side ($<35\text{ KB}$ JPEG/WebP data URL) to prevent `localStorage` `QuotaExceededError`.
- **FR-29**: `ActivityHeatmap` MUST display real solve timestamps recorded by `useUserTracker` and merged with synced LeetCode `submissionCalendar` data (zero fabricated past dates).

### Phase 3: Supabase Cohort Schema, Auth & Organization Sign-Up Unlock
- **FR-30**: Supabase migration `20261220_institutional_v2_sync.sql` MUST support roles `('student', 'faculty', 'professor', 'hod', 'org_admin', 'superadmin')`, provide `INSERT`/`UPDATE`/`SELECT` RLS policies on `academic_profiles` and `synced_coding_metrics`, and auto-provision profile rows on signup.
- **FR-31**: `InstitutionalRouteGate` and `AuthModal` MUST unlock **Institutional Student & Faculty Sign-Up / Login**, allowing AIML students to register with **Full Name**, **Email**, **University Roll Number**, **Batch** (`Batch 2028`, `Batch 2027`, `Batch 2029`), **Department**, and optional **LeetCode / GitHub handles**.
- **FR-32**: Student roll numbers MUST be uniquely assigned from user input (or deterministic unique roll fallback based on user ID/email) instead of hardcoded `2028-AIML-001`.

### Phase 4: Serverless LeetCode & GitHub Sync Proxy
- **FR-33**: Serverless endpoints `api/leetcode.js` and `api/github.js` MUST fetch LeetCode GraphQL (`matchedUser`, `userContestRanking`, `recentAcSubmissionList`) and GitHub profile/repos/contributions server-side without browser CORS errors.
- **FR-34**: `profileSyncService.js` MUST route through `/api/leetcode` and `/api/github` with automatic fallback to public proxies and enforce TTL caching to prevent GitHub 403 rate limits on shared college Wi-Fi.

### Phase 5: H.O.D. & Faculty Live Cohort Portal
- **FR-35**: `academicDataService.js` MUST synchronize students, coding metrics, batch assignments, and mentor evaluations with Supabase tables (`academic_profiles`, `synced_coding_metrics`, `batch_assignments`, `student_mentor_notes`) so H.O.D. and Faculty dashboards display all registered students across devices.
- **FR-36**: `InstitutionalPortalLayout.jsx` MUST provide full navigation across `H.O.D. Executive View` (`/portal/hod`), `Faculty Cohort & Assignments` (`/portal/faculty`), `Student Portal` (`/portal/student`), user role badge, theme toggle, and `Sign Out`.
- **FR-37**: Both `HODExecutiveView` and `FacultyCohortView` MUST include **Export Cohort CSV**, **Sync Cohort Profiles**, and **Assignment Completion Tracking**.
