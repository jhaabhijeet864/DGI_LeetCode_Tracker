-- Phase C0: Atomic Practice Submission
-- Creates submit_practice_attempt and skip_daily_task

-- 1. skip_daily_task
CREATE OR REPLACE FUNCTION public.skip_daily_task(p_task_id UUID)
RETURNS JSONB
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
    v_status public.task_status_enum;
BEGIN
    SELECT user_id, status INTO v_user_id, v_status
    FROM public.daily_tasks
    WHERE id = p_task_id;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Task not found';
    END IF;

    IF v_user_id != auth.uid() THEN
        RAISE EXCEPTION 'Not authorized';
    END IF;

    IF v_status != 'pending' THEN
        RAISE EXCEPTION 'Task is not pending';
    END IF;

    UPDATE public.daily_tasks
    SET status = 'skipped', completed_at = now()
    WHERE id = p_task_id;

    RETURN jsonb_build_object('task_id', p_task_id, 'status', 'skipped');
END;
$$;

GRANT EXECUTE ON FUNCTION public.skip_daily_task(UUID) TO authenticated;

-- 2. submit_practice_attempt
CREATE OR REPLACE FUNCTION public.submit_practice_attempt(
    p_client_event_id UUID,
    p_task_id UUID,
    p_problem_id UUID,
    p_outcome public.attempt_outcome_enum,
    p_duration_seconds INTEGER,
    p_self_confidence INTEGER,
    p_hint_count INTEGER,
    p_editorial_viewed BOOLEAN,
    p_failure_reason TEXT
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    v_attempt_id UUID;
    v_task_user_id UUID;
    v_task_problem_id UUID;
    v_task_status public.task_status_enum;
    v_review_days INTEGER;
    v_review_scheduled_for TIMESTAMP WITH TIME ZONE;
    v_review_action TEXT := 'none';
BEGIN
    -- Validations
    IF p_duration_seconds < 0 OR p_duration_seconds > 28800 THEN
        RAISE EXCEPTION 'Invalid duration';
    END IF;

    IF p_self_confidence < 1 OR p_self_confidence > 5 THEN
        RAISE EXCEPTION 'Invalid self confidence rating';
    END IF;

    -- Validate daily_task_id ownership and problem_id match
    SELECT user_id, problem_id, status INTO v_task_user_id, v_task_problem_id, v_task_status
    FROM public.daily_tasks 
    WHERE id = p_task_id FOR UPDATE;

    IF v_task_user_id IS NULL OR v_task_user_id != auth.uid() THEN
        RAISE EXCEPTION 'Task not found or not authorized';
    END IF;

    IF v_task_problem_id != p_problem_id THEN
        RAISE EXCEPTION 'Problem ID does not match daily task problem';
    END IF;

    -- Idempotency check
    SELECT id INTO v_attempt_id FROM public.user_problem_attempts 
    WHERE client_event_id = p_client_event_id AND user_id = auth.uid()
    LIMIT 1;
    
    IF v_attempt_id IS NOT NULL THEN
        -- If already processed, return existing state safely
        RETURN jsonb_build_object('attempt_id', v_attempt_id, 'created', false, 'task_status', v_task_status);
    END IF;

    -- Record the attempt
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
        source,
        notes
    ) VALUES (
        auth.uid(),
        p_client_event_id,
        p_problem_id,
        p_task_id,
        now() - make_interval(secs => p_duration_seconds),
        now(),
        p_duration_seconds,
        p_outcome,
        p_self_confidence,
        COALESCE(p_hint_count, 0),
        COALESCE(p_editorial_viewed, FALSE),
        'manual',
        p_failure_reason
    ) RETURNING id INTO v_attempt_id;

    -- Resolve Task State & Calculate Review Interval
    IF p_outcome IN ('solved', 'historical_solved') THEN
        -- Completed logic
        IF v_task_status = 'pending' THEN
            UPDATE public.daily_tasks 
            SET status = 'completed', completed_at = now()
            WHERE id = p_task_id;
            v_task_status := 'completed';
        END IF;

        -- Review interval calculation
        IF p_editorial_viewed THEN
            v_review_days := 1;
        ELSIF p_hint_count > 0 THEN
            v_review_days := 2;
        ELSIF p_self_confidence <= 3 THEN
            v_review_days := 3;
        ELSE
            v_review_days := 7;
        END IF;
    ELSE
        -- Failed / Timeout logic (task stays pending)
        -- Schedule a retry review for tomorrow
        v_review_days := 1;
    END IF;

    -- Schedule review
    v_review_scheduled_for := now() + make_interval(days => v_review_days);
    
    INSERT INTO public.review_queue (user_id, problem_id, due_at, status)
    VALUES (auth.uid(), p_problem_id, v_review_scheduled_for, 'pending');
    
    v_review_action := 'created';

    RETURN jsonb_build_object(
        'attempt_id', v_attempt_id,
        'created', true,
        'task_status', v_task_status,
        'review_scheduled_for', v_review_scheduled_for,
        'review_action', v_review_action
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_practice_attempt(UUID, UUID, UUID, public.attempt_outcome_enum, INTEGER, INTEGER, INTEGER, BOOLEAN, TEXT) TO authenticated;
