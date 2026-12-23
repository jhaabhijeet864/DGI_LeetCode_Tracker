-- ==============================================================================
-- 🏛️ Milestone v2.0 Institutional Cohort Cloud Synchronization & RLS Migration
-- Enables live multi-device AI & ML Department student registration, LeetCode/GitHub
-- metric sync, batch assignments, and H.O.D./Faculty cohort oversight.
-- ==============================================================================

-- 1. Seed Default DGI Organization, Department & Batches (Idempotent)
INSERT INTO public.organizations (name, slug, domain)
VALUES ('Dronacharya Group of Institutions (DGI)', 'dgi', 'dronacharya.info')
ON CONFLICT (slug) DO NOTHING;

-- 2. Extend academic_profiles to support all institutional roles and profile metadata
ALTER TABLE public.academic_profiles
  DROP CONSTRAINT IF EXISTS academic_profiles_role_check;

ALTER TABLE public.academic_profiles
  ADD CONSTRAINT academic_profiles_role_check
  CHECK (role IN ('superadmin', 'org_admin', 'hod', 'faculty', 'professor', 'student'));

ALTER TABLE public.academic_profiles
  ADD COLUMN IF NOT EXISTS linkedin_username TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS batch_name TEXT DEFAULT 'Batch 2028',
  ADD COLUMN IF NOT EXISTS department_name TEXT DEFAULT 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
  ADD COLUMN IF NOT EXISTS languages TEXT DEFAULT 'Python, C++',
  ADD COLUMN IF NOT EXISTS target_companies TEXT DEFAULT 'Google, Microsoft, Amazon',
  ADD COLUMN IF NOT EXISTS summary TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS status_tag TEXT DEFAULT 'Active' CHECK (status_tag IN ('Active', 'At-Risk', 'Exceptional', 'Needs Attention')),
  ADD COLUMN IF NOT EXISTS mentor_notes TEXT DEFAULT '';

-- 3. Extend synced_coding_metrics to store GitHub contribution calendar and solved problem slugs
ALTER TABLE public.synced_coding_metrics
  ADD COLUMN IF NOT EXISTS github_calendar JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS solved_problems TEXT[] DEFAULT '{}';

-- 3b. Extend batch_assignments to persist batch_key and faculty author name across devices
ALTER TABLE public.batch_assignments
  ADD COLUMN IF NOT EXISTS batch_key TEXT DEFAULT 'batch_aiml_2028',
  ADD COLUMN IF NOT EXISTS created_by_name TEXT DEFAULT 'AI & ML Faculty Mentor';

-- 4. Update Row Level Security (RLS) Policies for Live Cohort Leaderboard & Student Self-Sync

-- Trusted non-recursive helper to check whether the current authenticated user is Faculty / H.O.D. / Admin
CREATE OR REPLACE FUNCTION public.is_institutional_staff()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.academic_profiles
    WHERE user_id = auth.uid()
      AND role IN ('hod', 'faculty', 'professor', 'org_admin', 'superadmin')
  ) OR COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') IN ('hod', 'faculty', 'professor', 'org_admin', 'superadmin');
$$;

-- Clean up any legacy recursive policies from prior schema versions
DROP POLICY IF EXISTS "Faculty read org profiles" ON public.academic_profiles;
DROP POLICY IF EXISTS "Organization admins full access" ON public.academic_profiles;

-- Allow students to insert their own academic profile strictly with role 'student', and allow staff to upsert student records
DROP POLICY IF EXISTS "Users insert own profile" ON public.academic_profiles;
CREATE POLICY "Users insert own profile" ON public.academic_profiles
  FOR INSERT WITH CHECK (
    (auth.uid() = user_id AND role = 'student') OR public.is_institutional_staff()
  );

-- Allow all authenticated members of the cohort to view department leaderboard profiles
DROP POLICY IF EXISTS "Cohort members read department profiles" ON public.academic_profiles;
CREATE POLICY "Cohort members read department profiles" ON public.academic_profiles
  FOR SELECT TO authenticated USING (true);

-- Allow students to update own profile and faculty / HOD to update student evaluation notes and status tags
DROP POLICY IF EXISTS "Faculty update evaluation status" ON public.academic_profiles;
CREATE POLICY "Faculty update evaluation status" ON public.academic_profiles
  FOR UPDATE USING (
    auth.uid() = user_id OR public.is_institutional_staff()
  );

-- Allow students and staff (during cohort batch sync) to insert and update synced coding metrics
DROP POLICY IF EXISTS "Students insert own metrics" ON public.synced_coding_metrics;
CREATE POLICY "Students insert own metrics" ON public.synced_coding_metrics
  FOR INSERT WITH CHECK (
    auth.uid() = user_id OR public.is_institutional_staff()
  );

DROP POLICY IF EXISTS "Students update own metrics" ON public.synced_coding_metrics;
CREATE POLICY "Students update own metrics" ON public.synced_coding_metrics
  FOR UPDATE USING (
    auth.uid() = user_id OR public.is_institutional_staff()
  );

DROP POLICY IF EXISTS "Cohort read synced metrics" ON public.synced_coding_metrics;
CREATE POLICY "Cohort read synced metrics" ON public.synced_coding_metrics
  FOR SELECT TO authenticated USING (true);

-- Allow reading batch assignments across the cohort
DROP POLICY IF EXISTS "Cohort read batch assignments" ON public.batch_assignments;
CREATE POLICY "Cohort read batch assignments" ON public.batch_assignments
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Faculty manage batch assignments" ON public.batch_assignments;
CREATE POLICY "Faculty manage batch assignments" ON public.batch_assignments
  FOR ALL USING (public.is_institutional_staff())
  WITH CHECK (public.is_institutional_staff());

-- 5. Automatic Trigger to Provision academic_profiles & synced_coding_metrics on Auth Sign-Up
CREATE OR REPLACE FUNCTION public.handle_new_institutional_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  default_org_id UUID;
  meta_role TEXT;
  meta_name TEXT;
  meta_roll TEXT;
BEGIN
  SELECT id INTO default_org_id FROM public.organizations WHERE slug = 'dgi' LIMIT 1;

  -- Self-service signup strictly provisions student accounts; faculty/admin roles require admin assignment
  meta_role := 'student';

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
    meta_role,
    meta_roll,
    meta_name,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'leetcode_username', ''),
    (COALESCE(NEW.raw_user_meta_data->>'leetcode_username', '') <> ''),
    COALESCE(NEW.raw_user_meta_data->>'github_username', ''),
    (COALESCE(NEW.raw_user_meta_data->>'github_username', '') <> ''),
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

DROP TRIGGER IF EXISTS on_auth_user_created_institutional ON auth.users;
CREATE TRIGGER on_auth_user_created_institutional
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_institutional_user();
