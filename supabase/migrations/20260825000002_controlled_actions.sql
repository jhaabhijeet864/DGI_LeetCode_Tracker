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
CREATE OR REPLACE FUNCTION public.complete_daily_task(p_task_id UUID, p_status task_status_enum)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    -- Only allow the task owner to update their own task
    SELECT user_id INTO v_user_id FROM public.daily_tasks WHERE id = p_task_id;
    
    IF v_user_id IS NULL OR v_user_id != auth.uid() THEN
        RAISE EXCEPTION 'Not authorized or task not found';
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
REVOKE EXECUTE ON FUNCTION public.complete_daily_task(UUID, task_status_enum) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_daily_task(UUID, task_status_enum) TO authenticated;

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
BEGIN
    -- Validations
    IF p_duration_seconds < 0 OR p_duration_seconds > 28800 THEN
        RAISE EXCEPTION 'Invalid duration';
    END IF;

    IF p_self_confidence < 1 OR p_self_confidence > 5 THEN
        RAISE EXCEPTION 'Invalid self confidence rating';
    END IF;

    -- Validate daily_task_id ownership if provided
    IF p_daily_task_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM public.daily_tasks WHERE id = p_daily_task_id AND user_id = auth.uid()) THEN
            RAISE EXCEPTION 'Task not found or not authorized';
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
        COALESCE(p_occurred_at, now()) - make_interval(secs => p_duration_seconds), -- Calculate started_at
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
    v_problem_1 UUID;
    v_problem_2 UUID;
    v_problem_3 UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Check if active plan already exists
    SELECT id INTO v_plan_id FROM public.user_plans 
    WHERE user_id = v_user_id AND status = 'active' 
    LIMIT 1;

    -- If no plan exists, create one
    IF v_plan_id IS NULL THEN
        INSERT INTO public.user_plans (user_id, target_type, target_date, status)
        VALUES (v_user_id, 'Campus', now() + interval '30 days', 'active')
        RETURNING id INTO v_plan_id;
    END IF;

    -- Generate starter tasks if none exist for today
    IF NOT EXISTS (
        SELECT 1 FROM public.daily_tasks 
        WHERE user_plan_id = v_plan_id AND scheduled_for = CURRENT_DATE
    ) THEN
        -- Select 3 random problems just for the starter tasks
        SELECT id INTO v_problem_1 FROM public.problems LIMIT 1;
        SELECT id INTO v_problem_2 FROM public.problems OFFSET 1 LIMIT 1;
        SELECT id INTO v_problem_3 FROM public.problems OFFSET 2 LIMIT 1;

        IF v_problem_1 IS NOT NULL THEN
            INSERT INTO public.daily_tasks (user_id, user_plan_id, problem_id, scheduled_for, task_type)
            VALUES (v_user_id, v_plan_id, v_problem_1, CURRENT_DATE, 'diagnostic');
        END IF;

        IF v_problem_2 IS NOT NULL THEN
            INSERT INTO public.daily_tasks (user_id, user_plan_id, problem_id, scheduled_for, task_type)
            VALUES (v_user_id, v_plan_id, v_problem_2, CURRENT_DATE, 'learn');
        END IF;

        IF v_problem_3 IS NOT NULL THEN
            INSERT INTO public.daily_tasks (user_id, user_plan_id, problem_id, scheduled_for, task_type)
            VALUES (v_user_id, v_plan_id, v_problem_3, CURRENT_DATE, 'revise');
        END IF;
    END IF;

    RETURN v_plan_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.start_default_free_plan() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_default_free_plan() TO authenticated;
