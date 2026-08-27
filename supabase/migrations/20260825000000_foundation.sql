-- Migration 001: Foundation
-- Generates the core tracking tables, constraints, and read-only catalog policies.

-- Enums
CREATE TYPE target_type_enum AS ENUM ('Campus', 'Product OA', 'Startup');
CREATE TYPE difficulty_enum AS ENUM ('Easy', 'Medium', 'Hard');
CREATE TYPE attempt_outcome_enum AS ENUM ('solved', 'hint_used', 'skipped', 'failed', 'historical_solved');
CREATE TYPE review_status_enum AS ENUM ('pending', 'reviewed');
CREATE TYPE task_type_enum AS ENUM ('learn', 'revise', 'test', 'diagnostic');
CREATE TYPE task_status_enum AS ENUM ('pending', 'completed', 'skipped');
CREATE TYPE plan_status_enum AS ENUM ('active', 'completed', 'paused', 'abandoned');
CREATE TYPE problem_set_type_enum AS ENUM ('diagnostic', 'sprint', 'timed_test', 'revision');
CREATE TYPE source_type_enum AS ENUM ('leetcode', 'internal', 'other', 'manual', 'import', 'legacy_import');

-- Profiles
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    target_type target_type_enum,
    target_date TIMESTAMP WITH TIME ZONE,
    daily_minutes INTEGER CHECK (daily_minutes BETWEEN 15 AND 360),
    leetcode_username TEXT,
    timezone TEXT DEFAULT 'Asia/Kolkata',
    onboarding_complete BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Topics
CREATE TABLE topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    parent_topic_id UUID REFERENCES topics(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Problems
CREATE TABLE problems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source source_type_enum DEFAULT 'internal',
    external_id TEXT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    source_url TEXT,
    difficulty difficulty_enum,
    estimated_minutes INTEGER CHECK (estimated_minutes BETWEEN 1 AND 480) DEFAULT 20,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Problem Topics
CREATE TABLE problem_topics (
    problem_id UUID REFERENCES problems(id) ON DELETE CASCADE,
    topic_id UUID REFERENCES topics(id) ON DELETE CASCADE,
    PRIMARY KEY (problem_id, topic_id)
);

-- Problem Sources
CREATE TABLE problem_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID REFERENCES problems(id) ON DELETE CASCADE,
    source_type source_type_enum,
    source_url TEXT,
    observed_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    confidence INTEGER CHECK (confidence BETWEEN 1 AND 5),
    notes TEXT
);

-- Problem Sets
CREATE TABLE problem_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    set_type problem_set_type_enum,
    target_type target_type_enum,
    duration_days INTEGER CHECK (duration_days > 0),
    is_premium BOOLEAN DEFAULT FALSE,
    requires_entitlement_key TEXT,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Problem Set Items
CREATE TABLE problem_set_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_set_id UUID REFERENCES problem_sets(id) ON DELETE CASCADE,
    problem_id UUID REFERENCES problems(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    task_type task_type_enum,
    expected_minutes INTEGER CHECK (expected_minutes BETWEEN 1 AND 480),
    UNIQUE (problem_set_id, position)
);

-- User Plans
CREATE TABLE user_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    problem_set_id UUID REFERENCES problem_sets(id) ON DELETE SET NULL,
    product_id UUID, -- Will reference products in Migration 002
    target_type target_type_enum,
    target_date TIMESTAMP WITH TIME ZONE,
    daily_minutes INTEGER CHECK (daily_minutes BETWEEN 15 AND 360),
    status plan_status_enum DEFAULT 'active',
    started_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE UNIQUE INDEX idx_user_plans_one_active_per_user ON public.user_plans (user_id) WHERE (status = 'active');

-- Daily Tasks
CREATE TABLE daily_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    user_plan_id UUID NOT NULL REFERENCES user_plans(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    scheduled_for DATE NOT NULL,
    task_type task_type_enum NOT NULL,
    status task_status_enum DEFAULT 'pending',
    source source_type_enum DEFAULT 'manual',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    UNIQUE (user_id, user_plan_id, problem_id, scheduled_for, task_type)
);

-- User Problem Attempts
CREATE TABLE user_problem_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    client_event_id UUID,
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    daily_task_id UUID REFERENCES daily_tasks(id) ON DELETE SET NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    submitted_at TIMESTAMP WITH TIME ZONE,
    duration_seconds INTEGER CHECK (duration_seconds >= 0 AND duration_seconds <= 28800),
    outcome attempt_outcome_enum,
    self_confidence INTEGER CHECK (self_confidence BETWEEN 1 AND 5),
    hint_count INTEGER DEFAULT 0,
    editorial_viewed BOOLEAN DEFAULT FALSE,
    language_used TEXT,
    notes TEXT,
    source source_type_enum DEFAULT 'manual',
    external_submission_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (user_id, daily_task_id), -- Only one recorded outcome per daily task
    UNIQUE (user_id, client_event_id) -- Prevent offline sync duplication
);

-- Review Queue
CREATE TABLE review_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    due_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status review_status_enum DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE problem_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE problem_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE problem_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE problem_set_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_problem_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_queue ENABLE ROW LEVEL SECURITY;

-- Explicitly revoke direct DML access to enforce RPC usage
REVOKE INSERT, UPDATE, DELETE ON public.daily_tasks FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.user_plans FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.user_problem_attempts FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.review_queue FROM authenticated, anon;

-- Profiles: Client read/update own safe fields
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Catalog Tables: Public Read-Only for active records
CREATE POLICY "Anyone can view active problems" ON problems FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "Anyone can view topics" ON topics FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anyone can view problem topics" ON problem_topics FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anyone can view problem sources" ON problem_sources FOR SELECT TO authenticated USING (true);

-- Problem Sets: Public Read-Only for active records (Entitlement check handled at edge/RPC later)
CREATE POLICY "Anyone can view active problem sets" ON problem_sets FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "Anyone can view problem set items" ON problem_set_items FOR SELECT TO authenticated USING (true);

-- User Plans: Client Read Own
CREATE POLICY "Users can view own plans" ON user_plans FOR SELECT USING (auth.uid() = user_id);

-- Daily Tasks: Client Read Own (Writes via RPC later)
CREATE POLICY "Users can view own tasks" ON daily_tasks FOR SELECT USING (auth.uid() = user_id);

-- User Problem Attempts: Client Read Own
CREATE POLICY "Users can view own attempts" ON user_problem_attempts FOR SELECT USING (auth.uid() = user_id);

-- Review Queue: Client Read Own
CREATE POLICY "Users can view own review queue" ON review_queue FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);