-- Migration 003: Controlled Actions
-- Creates strictly controlled RPC functions (Security Definer) so clients can modify 
-- daily tasks and record attempts without being granted direct UPDATE privileges on tables.

-- 1. Helper Function: Check Entitlement
CREATE OR REPLACE FUNCTION has_active_entitlement(required_key TEXT)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
    has_access BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM entitlements
        WHERE user_id = auth.uid()
        AND entitlement_key = required_key
        AND starts_at <= now()
        AND (ends_at IS NULL OR ends_at > now())
        AND revoked_at IS NULL
    ) INTO has_access;
    
    RETURN has_access;
END;
$$;

-- 2. Complete Daily Task
CREATE OR REPLACE FUNCTION complete_daily_task(p_task_id UUID, p_status task_status_enum)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    -- Only allow the task owner to update their own task
    SELECT user_id INTO v_user_id FROM daily_tasks WHERE id = p_task_id;
    
    IF v_user_id IS NULL OR v_user_id != auth.uid() THEN
        RAISE EXCEPTION 'Not authorized or task not found';
    END IF;

    -- Update the task
    UPDATE daily_tasks
    SET 
        status = p_status,
        completed_at = now()
    WHERE id = p_task_id;

    RETURN TRUE;
END;
$$;

-- 3. Record Problem Attempt
CREATE OR REPLACE FUNCTION record_problem_attempt(
    p_problem_id UUID,
    p_daily_task_id UUID,
    p_duration_seconds INTEGER,
    p_outcome attempt_outcome_enum,
    p_self_confidence INTEGER,
    p_hint_count INTEGER,
    p_editorial_viewed BOOLEAN,
    p_source source_type_enum
)
RETURNS UUID
SECURITY DEFINER
SET search_path = public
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

    -- Insert the attempt for the authenticated user
    INSERT INTO user_problem_attempts (
        user_id,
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
        p_problem_id,
        p_daily_task_id,
        now() - make_interval(secs => p_duration_seconds), -- Calculate started_at
        now(),
        p_duration_seconds,
        p_outcome,
        p_self_confidence,
        COALESCE(p_hint_count, 0),
        COALESCE(p_editorial_viewed, FALSE),
        COALESCE(p_source, 'manual'::source_type_enum)
    ) RETURNING id INTO v_attempt_id;

    RETURN v_attempt_id;
END;
$$;
