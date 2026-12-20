# Milestone v2.0 — Code Review Report (`/gsd-code-review`)

**Target Branch**: `feat/v2-institutional-cohort-scale` (PR #3)
**Review Depth**: `deep` (Cross-file static analysis + live GitHub Actions CI & Vite bundle telemetry)

---

## Findings Summary

| ID | Severity | File(s) | Finding & Root Cause | Status | Remediation Applied |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CR-01** | **CRITICAL** | `src/lib/supabaseClient.js` (lines 75–88) | `@supabase/supabase-js@2.112.3` (`@supabase/realtime-js`) throws `Error: Node.js detected but native WebSocket not found` on Node.js $\le 20$. In `initSupabase()`, the `catch` block called `createClient()` a second time outside a `try/catch`, crashing Node 20 test runners in GitHub Actions. | **FIXED** | Added a safe `WebSocket` shim for non-browser Node environments lacking global `WebSocket` and guarded the fallback `createClient()` inside a nested `try/catch`. |
| **CR-02** | **HIGH** | `.github/workflows/ci-checks.yml`, `.github/workflows/pr-review-agent.yml` | 1. Workflows used `node-version: 20`, triggering `@supabase/supabase-js` Node 20 deprecation warnings.<br>2. In `pr-review-agent.yml`, `bash -e` exited before writing `exit_code=$?` to `$GITHUB_OUTPUT` when `npm test` failed, leaving `TEST_EXIT_CODE` blank. | **FIXED** | Upgraded workflows to `node-version: 22` and wrapped test/build steps in `if ...; then echo "exit_code=0" >> "$GITHUB_OUTPUT"; else echo "exit_code=1" >> "$GITHUB_OUTPUT"; fi`. |
| **CR-03** | **MEDIUM** | `vite.config.js`, `src/App.jsx` | Production build emitted a single `1,188.73 kB` JS bundle (`(!) Some chunks are larger than 500 kB after minification`) because `recharts`, `@supabase/supabase-js`, `lucide-react`, and all portal routes were eagerly bundled together. | **FIXED** | Added `manualChunks` in `vite.config.js` (`vendor-react`, `vendor-charts`, `vendor-supabase`, `vendor-icons`) and `React.lazy` + `<Suspense>` route splitting in `src/App.jsx`. |
| **CR-04** | **MEDIUM** | `src/components/portal/StudentInspectorPageView.jsx` | `student` was memoized solely on `[rollNumber]`. When `handleSyncLiveData()` updated `academicDataService` or when opening a URL-encoded roll number on a fresh reload before `syncFromSupabase()` finished, the view did not re-render with updated metrics. | **FIXED** | Decoded `decodeURIComponent(rollNumber)`, subscribed to `dgi_academic_data_updated`, triggered `academicDataService.syncFromSupabase()` on mount, and updated state after live sync. |
| **CR-05** | **LOW** | `src/components/Header.jsx` | Clicking **Academic Portal** while logged in as a student (`role === 'student'`) always navigated to `/portal/hod` instead of `/portal/student`. | **FIXED** | Updated `Header.jsx` to route logged-in students directly to `/portal/student` while routing faculty/H.O.D. to `/portal/hod`. |
