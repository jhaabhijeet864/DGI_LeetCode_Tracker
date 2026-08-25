-- Migration 003: Controlled Actions
-- Creates strictly controlled RPC functions (Security Definer) so clients can modify 
-- daily tasks and record attempts without being granted direct UPDATE privileges on tables.

-- 1. Helper Function: Check Entitlement
CREATE OR REPLACE FUNCTION public.has_active_entitlement(required_key TEXT)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    has_access BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM public.entitlements e
        WHERE e.user_id = auth.uid()
        AND e.entitlement_key = required_key
        AND e.starts_at <= now()
        AND (e.ends_at IS NULL OR e.ends_at > now())
        AND e.revoked_at IS NULL
    ) INTO has_access;
    
    RETURN has_access;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.has_active_entitlement(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_active_entitlement(TEXT) TO authenticated;

-- 2. Complete Daily Task
CREATE OR REPLACE FUNCTION public.complete_daily_task(p_task_id UUID, p_status public.task_status_enum)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
    v_current_status public.task_status_enum;
BEGIN
    -- Validate requested status is a valid terminal transition
    IF p_status NOT IN ('completed'::public.task_status_enum, 'skipped'::public.task_status_enum) THEN
        RAISE EXCEPTION 'Invalid status transition: target status must be completed or skipped';
    END IF;

    -- Lock the row for update and retrieve current state
    SELECT user_id, status INTO v_user_id, v_current_status 
    FROM public.daily_tasks 
    WHERE id = p_task_id 
    FOR UPDATE;
    
    IF v_user_id IS NULL OR v_user_id != auth.uid() THEN
        RAISE EXCEPTION 'Not authorized or task not found';
    END IF;

    IF v_current_status != 'pending'::public.task_status_enum THEN
        RAISE EXCEPTION 'Task is already in a terminal state';
    END IF;

    -- Update the task
    UPDATE public.daily_tasks
    SET 
        status = p_status,
        completed_at = now()
    WHERE id = p_task_id;

    RETURN TRUE;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.complete_daily_task(UUID, public.task_status_enum) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_daily_task(UUID, public.task_status_enum) TO authenticated;

-- 3. Record Problem Attempt
CREATE OR REPLACE FUNCTION public.record_problem_attempt(
    p_client_event_id UUID,
    p_problem_id UUID,
    p_daily_task_id UUID,
    p_duration_seconds INTEGER,
    p_outcome public.attempt_outcome_enum,
    p_self_confidence INTEGER,
    p_hint_count INTEGER,
    p_editorial_viewed BOOLEAN,
    p_source public.source_type_enum,
    p_occurred_at TIMESTAMP WITH TIME ZONE DEFAULT now()
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    v_attempt_id UUID;
    v_task_problem_id UUID;
    v_task_user_id UUID;
BEGIN
    -- Validations
    IF p_duration_seconds < 0 OR p_duration_seconds > 28800 THEN
        RAISE EXCEPTION 'Invalid duration';
    END IF;

    IF p_self_confidence < 1 OR p_self_confidence > 5 THEN
        RAISE EXCEPTION 'Invalid self confidence rating';
    END IF;

    -- Validate daily_task_id ownership and problem_id match if provided
    IF p_daily_task_id IS NOT NULL THEN
        SELECT user_id, problem_id INTO v_task_user_id, v_task_problem_id 
        FROM public.daily_tasks 
        WHERE id = p_daily_task_id;

        IF v_task_user_id IS NULL OR v_task_user_id != auth.uid() THEN
            RAISE EXCEPTION 'Task not found or not authorized';
        END IF;

        IF v_task_problem_id != p_problem_id THEN
            RAISE EXCEPTION 'Problem ID does not match daily task problem';
        END IF;
    END IF;

    -- Idempotency check
    IF p_client_event_id IS NOT NULL THEN
        SELECT id INTO v_attempt_id FROM public.user_problem_attempts 
        WHERE client_event_id = p_client_event_id AND user_id = auth.uid()
        LIMIT 1;
        
        IF v_attempt_id IS NOT NULL THEN
            RETURN jsonb_build_object('attempt_id', v_attempt_id, 'created', false);
        END IF;
    END IF;

    INSERT INTO public.user_problem_attempts (
        user_id,
        client_event_id,
        problem_id,
        daily_task_id,
        started_at,
        submitted_at,
        duration_seconds,
        outcome,
        self_confidence,
        hint_count,
        editorial_viewed,
        source
    ) VALUES (
        auth.uid(),
        p_client_event_id,
        p_problem_id,
        p_daily_task_id,
        COALESCE(p_occurred_at, now()) - make_interval(secs => p_duration_seconds),
        COALESCE(p_occurred_at, now()),
        p_duration_seconds,
        p_outcome,
        p_self_confidence,
        COALESCE(p_hint_count, 0),
        COALESCE(p_editorial_viewed, FALSE),
        COALESCE(p_source, 'manual'::public.source_type_enum)
    ) RETURNING id INTO v_attempt_id;

    RETURN jsonb_build_object('attempt_id', v_attempt_id, 'created', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.record_problem_attempt(UUID, UUID, UUID, INTEGER, public.attempt_outcome_enum, INTEGER, INTEGER, BOOLEAN, public.source_type_enum, TIMESTAMP WITH TIME ZONE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_problem_attempt(UUID, UUID, UUID, INTEGER, public.attempt_outcome_enum, INTEGER, INTEGER, BOOLEAN, public.source_type_enum, TIMESTAMP WITH TIME ZONE) TO authenticated;

-- 4. Start Default Free Plan
CREATE OR REPLACE FUNCTION public.start_default_free_plan()
RETURNS UUID
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    v_plan_id UUID;
    v_user_id UUID := auth.uid();
    v_target_type public.target_type_enum;
    v_target_date TIMESTAMP WITH TIME ZONE;
    v_daily_minutes INTEGER;
    v_timezone TEXT;
    v_onboarding_complete BOOLEAN;
    v_today_date DATE;
    v_problem_1 UUID;
    v_problem_2 UUID;
    v_problem_3 UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Load profile settings
    SELECT 
        target_type, 
        target_date, 
        daily_minutes, 
        timezone, 
        onboarding_complete 
    INTO 
        v_target_type, 
        v_target_date, 
        v_daily_minutes, 
        v_timezone, 
        v_onboarding_complete 
    FROM public.profiles 
    WHERE id = v_user_id;

    IF v_onboarding_complete IS NOT TRUE OR v_target_type IS NULL OR v_target_date IS NULL OR v_daily_minutes IS NULL THEN
        RAISE EXCEPTION 'Onboarding incomplete or missing plan details';
    END IF;

    v_today_date := (now() AT TIME ZONE COALESCE(v_timezone, 'Asia/Kolkata'))::date;

    -- Concurrency-safe plan creation using partial unique index
    INSERT INTO public.user_plans (user_id, target_type, target_date, daily_minutes, status)
    VALUES (v_user_id, v_target_type, v_target_date, v_daily_minutes, 'active'::public.plan_status_enum)
    ON CONFLICT (user_id) WHERE (status = 'active') DO NOTHING;

    -- Fetch active plan ID (either just created or existing)
    SELECT id INTO v_plan_id 
    FROM public.user_plans 
    WHERE user_id = v_user_id AND status = 'active'::public.plan_status_enum
    LIMIT 1;

    -- Generate starter tasks if none exist for today (in user timezone)
    IF NOT EXISTS (
        SELECT 1 FROM public.daily_tasks 
        WHERE user_plan_id = v_plan_id AND scheduled_for = v_today_date
    ) THEN
        -- Curated starter set: 1 learn, 1 revise, 1 test
        SELECT id INTO v_problem_1 FROM public.problems ORDER BY title ASC LIMIT 1;
        SELECT id INTO v_problem_2 FROM public.problems ORDER BY title ASC OFFSET 1 LIMIT 1;
        SELECT id INTO v_problem_3 FROM public.problems ORDER BY title ASC OFFSET 2 LIMIT 1;

        -- 1. Learning task
        IF v_problem_1 IS NOT NULL THEN
            INSERT INTO public.daily_tasks (user_id, user_plan_id, problem_id, scheduled_for, task_type)
            VALUES (v_user_id, v_plan_id, v_problem_1, v_today_date, 'learn'::public.task_type_enum)
            ON CONFLICT (user_id, user_plan_id, problem_id, scheduled_for, task_type) DO NOTHING;
        END IF;

        -- 2. Revision/Readiness task
        IF v_problem_2 IS NOT NULL THEN
            INSERT INTO public.daily_tasks (user_id, user_plan_id, problem_id, scheduled_for, task_type)
            VALUES (v_user_id, v_plan_id, v_problem_2, v_today_date, 'revise'::public.task_type_enum)
            ON CONFLICT (user_id, user_plan_id, problem_id, scheduled_for, task_type) DO NOTHING;
        END IF;

        -- 3. Timed task
        IF v_problem_3 IS NOT NULL THEN
            INSERT INTO public.daily_tasks (user_id, user_plan_id, problem_id, scheduled_for, task_type)
            VALUES (v_user_id, v_plan_id, v_problem_3, v_today_date, 'test'::public.task_type_enum)
            ON CONFLICT (user_id, user_plan_id, problem_id, scheduled_for, task_type) DO NOTHING;
        END IF;
    END IF;

    RETURN v_plan_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.start_default_free_plan() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_default_free_plan() TO authenticated;
