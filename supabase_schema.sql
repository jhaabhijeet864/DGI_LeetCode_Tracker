-- DGI Placement Readiness OS: Phase 3 SQL Schema
-- This script creates the core relational tables for the habit-tracking layer and applies Row Level Security (RLS).

-- 1. Profiles Table (Extends Auth)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    target_type TEXT CHECK (target_type IN ('Campus', 'Product OA', 'Startup')),
    target_date TIMESTAMP WITH TIME ZONE,
    daily_minutes INTEGER DEFAULT 60,
    leetcode_username TEXT,
    onboarding_complete BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Problems Table (Curated Library - Read Only for Users)
CREATE TABLE problems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    difficulty TEXT CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    topic_tags TEXT[],
    estimated_minutes INTEGER DEFAULT 20,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. User Problem Attempts (Analytics Engine)
CREATE TABLE user_problem_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    outcome TEXT CHECK (outcome IN ('solved', 'hint_used', 'skipped', 'failed')),
    duration_seconds INTEGER CHECK (duration_seconds >= 0),
    self_confidence INTEGER CHECK (self_confidence BETWEEN 1 AND 5),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- 4. Review Queue (Spaced Repetition)
CREATE TABLE review_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    due_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT CHECK (status IN ('pending', 'reviewed')) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Daily Tasks (The Habit Loop)
CREATE TABLE daily_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    task_type TEXT CHECK (task_type IN ('learn', 'revise', 'test')),
    status TEXT CHECK (status IN ('pending', 'completed')) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);


-- ==========================================
-- ROW LEVEL SECURITY (RLS) IMPLEMENTATION
-- ==========================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_problem_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_tasks ENABLE ROW LEVEL SECURITY;

-- 1. Profiles: Users can only read and update their own profile
CREATE POLICY "Users can view own profile" 
    ON profiles FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
    ON profiles FOR UPDATE 
    USING (auth.uid() = id);

-- 2. Problems: All authenticated users can read problems, but cannot modify
CREATE POLICY "Anyone can view problems" 
    ON problems FOR SELECT 
    TO authenticated 
    USING (true);

-- 3. User Problem Attempts: Users can only create and read their own attempts
CREATE POLICY "Users can view own attempts" 
    ON user_problem_attempts FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own attempts" 
    ON user_problem_attempts FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own attempts" 
    ON user_problem_attempts FOR UPDATE 
    USING (auth.uid() = user_id);

-- 4. Review Queue: Users can only manage their own queue
CREATE POLICY "Users can view own review queue" 
    ON review_queue FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own review queue" 
    ON review_queue FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own review queue" 
    ON review_queue FOR UPDATE 
    USING (auth.uid() = user_id);

-- 5. Daily Tasks: Users can only manage their own tasks
CREATE POLICY "Users can view own tasks" 
    ON daily_tasks FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update own tasks" 
    ON daily_tasks FOR UPDATE 
    USING (auth.uid() = user_id);
-- (Note: Insertions to daily_tasks will likely be handled by a secure backend Edge Function when a plan is assigned, but if client needs insert access:)
CREATE POLICY "Users can insert own tasks" 
    ON daily_tasks FOR INSERT 
    WITH CHECK (auth.uid() = user_id);
