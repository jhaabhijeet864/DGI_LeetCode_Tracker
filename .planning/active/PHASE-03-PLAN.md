# Phase 3 Plan: Supabase Cohort Schema, Auth & Organization Sign-Up Unlock

## Objective
Unlock institutional sign-up for the entire AI & ML Department cohort, capture University Roll Number, Batch, Section, and Coding Handles at registration, remove insecure password-reset OTP bypasses, and align the Supabase PostgreSQL schema + RLS policies for multi-device cohort sync.

## Tasks
1. **Supabase v2 Migration (`supabase/migrations/20261220_institutional_v2_sync.sql`)**:
   - Seed default DGI organization (`org_dgi_01`), AI & ML department (`dept_aiml`), and batches (`batch_aiml_2027`, `batch_aiml_2028`, `batch_aiml_2029`).
   - Expand `academic_profiles.role` check constraint to `('student', 'faculty', 'professor', 'hod', 'org_admin', 'superadmin')` and add `section`, `linkedin_username`, `avatar_url`, `target_companies`, `languages`, and `summary` columns.
   - Add `github_calendar` and `solved_problems` columns to `synced_coding_metrics`.
   - Add RLS policies allowing authenticated users to `INSERT` and `UPDATE` their own `academic_profiles` and `synced_coding_metrics`, and allowing cohort members & faculty in the same organization to read cohort leaderboard profiles & metrics, create/read `batch_assignments`, and manage `student_mentor_notes`.
   - Create an `on_auth_user_created` trigger (`handle_new_institutional_user`) that automatically populates `academic_profiles` and `synced_coding_metrics` when a student or faculty member signs up via Supabase Auth.
2. **Unlock Institutional Sign-Up & Onboarding (`src/components/AuthModal.jsx`, `src/components/portal/InstitutionalRouteGate.jsx`, `src/context/AuthContext.jsx`)**:
   - Update `InstitutionalRouteGate.jsx` so unauthenticated visitors see clear options for **Student Cohort Sign-Up / Login** as well as **Faculty & H.O.D. Portal Login**.
   - Enhance `AuthModal.jsx` Sign-Up form with institutional fields:
     - **University Roll Number** (e.g., `2028-AIML-042` or AKTU roll number)
     - **Academic Batch & Section** (`Batch 2028 (3rd Year)`, `Batch 2027 (4th Year)`, `Batch 2029 (2nd Year)`)
     - **LeetCode Username** & **GitHub Username** (optional at signup, auto-synced on account creation)
   - Remove the insecure client-side `fakeOtp` fallback in `AuthContext.jsx` password recovery.
   - Move faculty/HOD credential verification away from hardcoded plaintext in `README.md`, supporting both Supabase Auth accounts with `role: 'hod' | 'faculty'` and environment-configurable institutional access.
3. **Unlock Batch & Roll Number Editing in `src/components/ProfileView.jsx`**:
   - Allow students to select their Batch (`Batch 2028`, `Batch 2027`, `Batch 2029`) and Department, and generate a deterministic unique Roll Number fallback based on user ID/email rather than colliding on `'2028-AIML-001'`.

## Verification Plan
- Test student registration with custom roll numbers, batches, and handles in `scripts/tests/run-all-tests.mjs`.
- Verify no two distinct students ever collide on `2028-AIML-001`.
- **Automated Security Check**:
  - Verify password length validation (minimum 8 characters for new signups, backward-compatible login), removal of simulated OTP bypass, and strict RLS policy definitions in `20261220_institutional_v2_sync.sql`.
