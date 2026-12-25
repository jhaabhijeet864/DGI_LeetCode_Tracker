-- ==============================================================================
-- 🔒 Milestone v2.1 Security & Schema Hardening Migration
-- Resolves SEC-01, SEC-02, SEC-03, SEC-04, and DB-01..DB-05:
--   1. Prevents student-to-staff RLS self-promotion via cumulative UPDATE policies.
--   2. Adds BEFORE UPDATE trigger protecting role, org_id, status_tag, and mentor_notes.
--   3. Creates sanitized cohort_leaderboard_view to protect student PII & faculty notes.
--   4. Enforces case-insensitive unique (org_id, roll_number) index.
--   5. Adds metric provenance columns & updates student_mentor_notes RLS for hod/faculty.
-- ==============================================================================

-- 1. Harden SECURITY DEFINER staff-check function (DB-05)
CREATE OR REPLACE FUNCTION public.is_institutional_staff()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.academic_profiles
    WHERE user_id = auth.uid()
      AND role IN ('hod', 'faculty', 'professor', 'org_admin', 'superadmin')
  ) OR COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') IN ('hod', 'faculty', 'professor', 'org_admin', 'superadmin');
$$;

REVOKE ALL ON FUNCTION public.is_institutional_staff() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_institutional_staff() TO authenticated, service_role;

-- 2. Remove cumulative permissive UPDATE policies on academic_profiles (SEC-01)
DROP POLICY IF EXISTS "Students update own profile" ON public.academic_profiles;
DROP POLICY IF EXISTS "Faculty update evaluation status" ON public.academic_profiles;
DROP POLICY IF EXISTS "Students update own profile safely" ON public.academic_profiles;
DROP POLICY IF EXISTS "Institutional staff update profiles" ON public.academic_profiles;

-- Students can only update their own row AND resulting row must remain 'student'
CREATE POLICY "Students update own profile safely" ON public.academic_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND role = 'student')
  WITH CHECK (auth.uid() = user_id AND role = 'student');

-- Institutional staff can update profiles within their scope
CREATE POLICY "Institutional staff update profiles" ON public.academic_profiles
  FOR UPDATE TO authenticated
  USING (public.is_institutional_staff())
  WITH CHECK (public.is_institutional_staff());

-- 3. Column-level guard trigger preventing non-staff from altering role, org_id, or evaluations (SEC-01, SEC-04)
CREATE OR REPLACE FUNCTION public.guard_academic_profile_updates()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_institutional_staff() THEN
    -- Non-staff users cannot escalate their role or modify staff-controlled fields
    NEW.role := OLD.role;
    NEW.org_id := OLD.org_id;
    NEW.department_id := OLD.department_id;
    NEW.status_tag := OLD.status_tag;
    NEW.mentor_notes := OLD.mentor_notes;
    -- Handle verification flags require server/staff verification, not self-assertion
    IF NEW.leetcode_username IS DISTINCT FROM OLD.leetcode_username THEN
      NEW.leetcode_verified := FALSE;
    ELSE
      NEW.leetcode_verified := OLD.leetcode_verified;
    END IF;
    IF NEW.github_username IS DISTINCT FROM OLD.github_username THEN
      NEW.github_verified := FALSE;
    ELSE
      NEW.github_verified := OLD.github_verified;
    END IF;
  END IF;
  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_academic_profile_updates ON public.academic_profiles;
CREATE TRIGGER trg_guard_academic_profile_updates
  BEFORE UPDATE ON public.academic_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_academic_profile_updates();

-- 4. Sanitized Cohort Leaderboard View excluding private emails, mentor notes & tokens (SEC-02)
CREATE OR REPLACE VIEW public.cohort_leaderboard_view AS
SELECT
  p.user_id,
  p.org_id,
  p.roll_number,
  p.full_name,
  p.avatar_url,
  p.batch_name,
  p.department_name,
  p.leetcode_username,
  p.leetcode_verified,
  p.github_username,
  p.github_verified,
  p.linkedin_username,
  p.updated_at
FROM public.academic_profiles p
WHERE p.role = 'student';

GRANT SELECT ON public.cohort_leaderboard_view TO authenticated;

-- 5. Unique Roll Number Constraint within Organization (SEC-04)
CREATE UNIQUE INDEX IF NOT EXISTS idx_academic_profiles_org_roll_unique
  ON public.academic_profiles (org_id, UPPER(TRIM(roll_number)))
  WHERE roll_number IS NOT NULL AND TRIM(roll_number) <> '';

-- 6. Metric Provenance & Verification State Columns (SEC-03)
ALTER TABLE public.synced_coding_metrics
  ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'client_sync',
  ADD COLUMN IF NOT EXISTS verification_state TEXT DEFAULT 'unverified' CHECK (verification_state IN ('unverified', 'verified', 'self_reported')),
  ADD COLUMN IF NOT EXISTS sync_status TEXT DEFAULT 'idle' CHECK (sync_status IN ('idle', 'synced', 'partial_failure', 'failed')),
  ADD COLUMN IF NOT EXISTS last_attempted_sync_at TIMESTAMPTZ;

-- 7. Update student_mentor_notes RLS to include 'hod' and 'faculty' roles (DB-03, DB-04)
DROP POLICY IF EXISTS "Faculty manage mentor notes" ON public.student_mentor_notes;
CREATE POLICY "Faculty manage mentor notes" ON public.student_mentor_notes
  FOR ALL TO authenticated
  USING (public.is_institutional_staff())
  WITH CHECK (public.is_institutional_staff());

-- 8. Harden signup trigger so unverified handles default to FALSE (SEC-04, DB-05)
CREATE OR REPLACE FUNCTION public.handle_new_institutional_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  default_org_id UUID;
  meta_name TEXT;
  meta_roll TEXT;
BEGIN
  SELECT id INTO default_org_id FROM public.organizations WHERE slug = 'dgi' LIMIT 1;

  meta_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1));
  meta_roll := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'roll_number'), ''), '2028-AIML-' || UPPER(SUBSTRING(REPLACE(NEW.id::text, '-', '') FROM 1 FOR 6)));

  INSERT INTO public.academic_profiles (
    user_id,
    org_id,
    role,
    roll_number,
    full_name,
    email,
    leetcode_username,
    leetcode_verified,
    github_username,
    github_verified,
    linkedin_username,
    batch_name,
    department_name
  ) VALUES (
    NEW.id,
    default_org_id,
    'student',
    meta_roll,
    meta_name,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'leetcode_username', ''),
    FALSE,
    COALESCE(NEW.raw_user_meta_data->>'github_username', ''),
    FALSE,
    COALESCE(NEW.raw_user_meta_data->>'linkedin_username', ''),
    COALESCE(NEW.raw_user_meta_data->>'batch', 'Batch 2028'),
    COALESCE(NEW.raw_user_meta_data->>'department', 'Department of Artificial Intelligence & Machine Learning (AI & ML)')
  )
  ON CONFLICT (user_id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    roll_number = COALESCE(NULLIF(EXCLUDED.roll_number, ''), public.academic_profiles.roll_number),
    leetcode_username = COALESCE(NULLIF(EXCLUDED.leetcode_username, ''), public.academic_profiles.leetcode_username),
    github_username = COALESCE(NULLIF(EXCLUDED.github_username, ''), public.academic_profiles.github_username),
    updated_at = timezone('utc'::text, now());

  INSERT INTO public.synced_coding_metrics (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;
