# Phase 5 Plan: H.O.D. & Faculty Live Cohort Dashboard, Assignments & CSV Export

## Objective
Connect `academicDataService.js` and all Institutional Portal views (`InstitutionalPortalLayout`, `HODExecutiveView`, `FacultyCohortView`, `StudentPortalView`, `StudentInspectorPageView`) to Supabase so the H.O.D. and Faculty Mentors can monitor the entire AIML branch in real time across devices, track assignment completion, sync batch profiles in one click, and export CSV dossiers.

## Tasks
1. **Cloud-First `src/services/academicDataService.js`**:
   - Import `supabase` and `isSupabaseConfigured` from `../lib/supabaseClient.js`.
   - Implement `syncFromSupabase()` to load all cohort students (`academic_profiles` joined with `synced_coding_metrics` and `student_mentor_notes` + `user_progress`), assignments (`batch_assignments`), and merge with local cache.
   - Update `registerOrSyncStudent()`, `updateStudentHandles()`, `updateStudentEvaluation()`, `syncLiveStudentProfile()`, and `createAssignment()` to persist directly to Supabase (`academic_profiles`, `synced_coding_metrics`, `batch_assignments`, `student_mentor_notes`) in addition to updating local state and dispatching `dgi_academic_data_updated`.
   - Add `syncAllCohortProfiles()` with concurrency control (batch of 3 at a time) so the H.O.D. or Faculty can refresh live LeetCode/GitHub stats for the entire AIML roster with one click.
   - Compute real **Assignment Completion Status** per student by checking how many of an assignment's `problem_ids` / `problem_titles` exist in the student's `solved_problems` list.
2. **Complete Portal Navigation (`src/components/portal/InstitutionalPortalLayout.jsx`)**:
   - Restore navigation tabs in the top bar:
     - `Executive Analytics` (`/portal/hod`)
     - `Cohort & Assignments` (`/portal/faculty`)
     - `Student Portal` (`/portal/student`)
   - Add active user role badge, theme toggle (`dark`/`cream`), and `Sign Out` button in the portal header.
3. **Reactive H.O.D., Faculty & Student Views (`HODExecutiveView.jsx`, `FacultyCohortView.jsx`, `StudentPortalView.jsx`, `StudentInspectorPageView.jsx`)**:
   - Subscribe to `dgi_academic_data_updated` and trigger `academicDataService.syncFromSupabase()` on mount so newly registered students appear immediately without page reload.
   - Add **"Sync All Cohort Profiles"** and **"Export Cohort CSV"** buttons to both `HODExecutiveView.jsx` and `FacultyCohortView.jsx`.
   - Fix `StudentPortalView.jsx` to automatically resolve the currently logged-in student (`useAuth().user`) rather than hardcoding `rollNumber = '2028-AIML-001'`, and allow students to link/sync their LeetCode & GitHub handles and see their live completion progress on each faculty-assigned problem set.

## Verification Plan
- Write comprehensive integration tests in `scripts/tests/v2-milestone-tests.mjs` covering:
  - Multi-student registration without roll-number collision
  - Assignment problem-slug matching & student completion percentage calculation
  - CSV export formatting & escaping
  - Compact problem dataset hydration
  - Serverless API input sanitization
- Run `npm test` and `npm run build` and verify zero errors.
- **Automated Security Check**:
  - Verify CSV export sanitizes formula injection characters (`=`, `+`, `-`, `@`) and all user inputs are safely rendered via React JSX escaping.
