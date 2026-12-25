# Supabase Backend
This directory contains the PostgreSQL schema and Row Level Security (RLS) migrations managed by Supabase.

## Structure
- `migrations/20260815_institutional_schema.sql`: Initial institutional multi-tenant schema (`organizations`, `departments`, `batches`, `academic_profiles`, `synced_coding_metrics`, `batch_assignments`, `student_mentor_notes`).
- `migrations/20261220_institutional_v2_sync.sql`: Milestone v2.0 cohort sync columns, `is_institutional_staff()`, and `on_auth_user_created_institutional` trigger.
- `migrations/20261225_security_and_schema_hardening.sql`: Milestone v2.1 RLS hardening (`WITH CHECK` role guards, `trg_guard_academic_profile_updates`, `cohort_leaderboard_view`, unique `(org_id, roll_number)` index, and metric provenance columns).

## Setup
Refer to `SUPABASE_SETUP.md` in the root directory for full configuration instructions.
