-- ==============================================================================
-- 🏛️ Institutional Progress & Project Monitoring Database Schema (PostgreSQL + RLS)
-- Provides multi-tenant data isolation for Colleges, H.O.D.s, Professors & Students
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Organizations / Colleges
CREATE TABLE IF NOT EXISTS public.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    domain TEXT,
    logo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 3. Academic Departments (e.g. CSE, IT, ECE)
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    hod_user_id UUID,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 4. Batches / Sections (e.g. "CSE 2026 - Section A")
CREATE TABLE IF NOT EXISTS public.batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id UUID REFERENCES public.departments(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    graduation_year INT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 5. Extended Academic Profiles
CREATE TABLE IF NOT EXISTS public.academic_profiles (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    org_id UUID REFERENCES public.organizations(id),
    department_id UUID REFERENCES public.departments(id),
    batch_id UUID REFERENCES public.batches(id),
    role TEXT NOT NULL CHECK (role IN ('superadmin', 'org_admin', 'professor', 'student')),
    roll_number TEXT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    leetcode_username TEXT,
    leetcode_verified BOOLEAN DEFAULT FALSE,
    github_username TEXT,
    github_verified BOOLEAN DEFAULT FALSE,
    verification_code TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 6. Synchronized LeetCode & GitHub Progress Metrics
CREATE TABLE IF NOT EXISTS public.synced_coding_metrics (
    user_id UUID PRIMARY KEY REFERENCES public.academic_profiles(user_id) ON DELETE CASCADE,
    total_solved INT DEFAULT 0,
    easy_solved INT DEFAULT 0,
    medium_solved INT DEFAULT 0,
    hard_solved INT DEFAULT 0,
    contest_rating INT DEFAULT 0,
    current_streak INT DEFAULT 0,
    active_days_year INT DEFAULT 0,
    submission_calendar JSONB DEFAULT '{}'::jsonb,
    github_commits_year INT DEFAULT 0,
    top_languages JSONB DEFAULT '[]'::jsonb,
    recent_repositories JSONB DEFAULT '[]'::jsonb,
    last_synced_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 7. Batch Problem Assignments (Created by Professors / HOD)
CREATE TABLE IF NOT EXISTS public.batch_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.academic_profiles(user_id),
    title TEXT NOT NULL,
    description TEXT,
    problem_ids TEXT[] NOT NULL,
    due_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 8. Professor Student Assessment Notes & Risk Flags
CREATE TABLE IF NOT EXISTS public.student_mentor_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES public.academic_profiles(user_id) ON DELETE CASCADE,
    mentor_id UUID REFERENCES public.academic_profiles(user_id) ON DELETE CASCADE,
    status_tag TEXT DEFAULT 'Active' CHECK (status_tag IN ('Active', 'At-Risk', 'Exceptional', 'Needs Attention')),
    notes TEXT,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- Row Level Security (RLS) Policies
-- ==============================================================================

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synced_coding_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_mentor_notes ENABLE ROW LEVEL SECURITY;

-- 1. Public reading of organization info
CREATE POLICY "Public read organizations" ON public.organizations
    FOR SELECT USING (true);

-- 2. Academic Profiles: Students read own, Faculty/HOD read within Organization
CREATE POLICY "Students read own profile" ON public.academic_profiles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Students update own profile" ON public.academic_profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Faculty read org profiles" ON public.academic_profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.academic_profiles faculty
            WHERE faculty.user_id = auth.uid() 
              AND faculty.role IN ('professor', 'org_admin', 'superadmin')
              AND faculty.org_id = academic_profiles.org_id
        )
    );

-- 3. Synced Coding Metrics
CREATE POLICY "Students read own metrics" ON public.synced_coding_metrics
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Faculty read org metrics" ON public.synced_coding_metrics
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.academic_profiles faculty
            JOIN public.academic_profiles target_student ON target_student.user_id = synced_coding_metrics.user_id
            WHERE faculty.user_id = auth.uid() 
              AND faculty.role IN ('professor', 'org_admin', 'superadmin')
              AND faculty.org_id = target_student.org_id
        )
    );

-- 4. Batch Assignments
CREATE POLICY "Enrolled students read batch assignments" ON public.batch_assignments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.academic_profiles student
            WHERE student.user_id = auth.uid() AND student.batch_id = batch_assignments.batch_id
        )
    );

CREATE POLICY "Faculty manage batch assignments" ON public.batch_assignments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.academic_profiles faculty
            WHERE faculty.user_id = auth.uid() AND faculty.role IN ('professor', 'org_admin', 'superadmin')
        )
    );

-- 5. Student Mentor Notes
CREATE POLICY "Faculty manage mentor notes" ON public.student_mentor_notes
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.academic_profiles faculty
            WHERE faculty.user_id = auth.uid() AND faculty.role IN ('professor', 'org_admin', 'superadmin')
        )
    );
