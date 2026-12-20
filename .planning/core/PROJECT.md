# DGI LeetCode Tracker & Institutional Academic Portal (v2.0)

## Core Value
A dual-purpose, high-performance technical interview preparation platform (470+ tech companies, 3,257 unique LeetCode DSA problems) and live cloud-synchronized Institutional Academic Monitoring Portal for the Department of Artificial Intelligence & Machine Learning (AI & ML), Dronacharya Group of Institutions (DGI).

## Milestone v2.0 Objectives
1. **Repo Hygiene, CI/CD & Gemini PR Review Agent (Phase 1)**:
   - Untrack leaked/temp files (`supabase/.temp/`, `scratch/`), remove hardcoded plaintext passwords from `README.md` and client bundles, and ignore generated local reports.
   - Fix GitHub Actions CI checks (`ci-checks.yml` on `push` + `pull_request` running full test suites + build), add `.github/labeler.yml` for `pr-labeler.yml`, fix workflow permissions, and implement a live **Google Gemini AI PR Review Agent** (`pr-review-agent.yml`).
2. **Data Pipeline Normalization, Caching & Storage Resilience (Phase 2)**:
   - Compress the 8.37 MB `public/data/problems.json` payload by normalizing unique problem metadata + compact company-period references and adding **IndexedDB / Cache API** client caching with graceful fallback.
   - Remove duplicate `src/data/problems.json`, add loading skeletons while problem data hydrates, isolate `useUserTracker` storage keys per user ID to prevent cross-account data leaks on shared lab PCs, compress uploaded avatars via `<canvas>` to prevent `QuotaExceededError`, and track real daily solve timestamps in `ActivityHeatmap`.
3. **Supabase v2 Schema, RLS & Unlocking Organization Sign-Up (Phase 3)**:
   - Add migration `supabase/migrations/20261220_institutional_v2_sync.sql` with aligned role constraints (`student`, `faculty`, `professor`, `hod`, `org_admin`, `superadmin`), `INSERT`/`UPSERT` RLS policies, and an automatic `on_auth_user_created` trigger.
   - Unlock **Student & Faculty Institutional Onboarding** in `InstitutionalRouteGate.jsx`, `AuthModal.jsx`, and `ProfileView.jsx` so AIML students can sign up with their actual **University Roll Number**, **Batch** (`Batch 2028`, `Batch 2027`, `Batch 2029`), **Section/Branch**, and **LeetCode / GitHub handles** without being locked out or colliding on `2028-AIML-001`.
4. **Serverless LeetCode & GitHub Sync Proxy & Rate-Limit Shield (Phase 4)**:
   - Add Vercel Serverless Functions (`api/leetcode.js` and `api/github.js`) to query LeetCode's official GraphQL API server-side (bypassing browser CORS blocks on `recentAcSubmissionList` and user stats) and proxy GitHub API requests with optional `GITHUB_TOKEN` support (5,000 req/hr) + cache headers.
   - Upgrade `profileSyncService.js` to use the serverless endpoints primary with multi-proxy fallbacks and 15-minute TTL caching in Supabase `synced_coding_metrics`.
5. **H.O.D. & Faculty Live Cohort Dashboard, Assignments & CSV Export (Phase 5)**:
   - Wire `academicDataService.js` to read/write live cohort records, assignments, and mentor evaluations to Supabase (`academic_profiles`, `synced_coding_metrics`, `batch_assignments`, `student_mentor_notes`) with real-time event broadcasting and local fallback.
   - Restore complete role-aware navigation in `InstitutionalPortalLayout.jsx` (`H.O.D. Executive View`, `Faculty Cohort & Assignments`, `Student Dossier & Verification`, `Sign Out`), add **1-Click Export Cohort CSV** and **Sync Entire Batch** controls to `HODExecutiveView.jsx` and `FacultyCohortView.jsx`, and track per-student assignment completion against their solved problem set.

---
*Last updated: 2026-12-20 for Milestone v2.0*
