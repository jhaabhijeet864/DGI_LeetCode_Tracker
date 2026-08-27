-- Migration 004: Payments Implementation (Phase D MVP)

-- ==========================================
-- 1. Modify public.products
-- ==========================================

-- Safely convert price_inr to price_paise
ALTER TABLE public.products ADD COLUMN price_paise INTEGER CHECK (price_paise >= 0);
UPDATE public.products SET price_paise = (price_inr * 100)::INTEGER;
ALTER TABLE public.products DROP COLUMN price_inr;
ALTER TABLE public.products ALTER COLUMN price_paise SET NOT NULL;

-- Ensure currency exists on products
ALTER TABLE public.products ADD COLUMN currency TEXT DEFAULT 'INR' NOT NULL;

-- Add problem_set mapping and entitlement_key
ALTER TABLE public.products ADD COLUMN problem_set_id UUID REFERENCES public.problem_sets(id);
ALTER TABLE public.products ADD COLUMN entitlement_key TEXT;

-- ==========================================
-- 2. Modify public.orders
-- ==========================================

-- Safely convert amount_inr to amount_paise
ALTER TABLE public.orders ADD COLUMN amount_paise INTEGER CHECK (amount_paise >= 0);
UPDATE public.orders SET amount_paise = (amount_inr * 100)::INTEGER;
ALTER TABLE public.orders DROP COLUMN amount_inr;
ALTER TABLE public.orders ALTER COLUMN amount_paise SET NOT NULL;

-- Safely add client_request_id
ALTER TABLE public.orders ADD COLUMN client_request_id UUID;
UPDATE public.orders SET client_request_id = gen_random_uuid() WHERE client_request_id IS NULL;
ALTER TABLE public.orders ALTER COLUMN client_request_id SET NOT NULL;
CREATE UNIQUE INDEX orders_client_request_id_key ON public.orders (client_request_id);

-- Add lifecycle columns
-- (created_at already exists in 20260825000001_commerce.sql)
ALTER TABLE public.orders ADD COLUMN expires_at TIMESTAMP WITH TIME ZONE;
-- (paid_at already exists in 20260825000001_commerce.sql)

-- Add payment_pending and expired to order_status_enum safely
ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'payment_pending';
ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'expired';

-- ==========================================
-- 3. Modify public.user_plans
-- ==========================================

ALTER TABLE public.user_plans ADD COLUMN plan_kind TEXT DEFAULT 'free' CHECK (plan_kind IN ('free', 'paid'));
ALTER TABLE public.user_plans ADD CONSTRAINT fk_user_plans_product_id FOREIGN KEY (product_id) REFERENCES public.products(id);

-- Drop old uniqueness constraint if exists
DROP INDEX IF EXISTS idx_user_plans_one_active_per_user;

-- Create partial unique indexes
CREATE UNIQUE INDEX idx_active_free_plan 
ON public.user_plans (user_id) 
WHERE status = 'active' AND plan_kind = 'free';

CREATE UNIQUE INDEX idx_active_paid_plan 
ON public.user_plans (user_id, product_id) 
WHERE status = 'active' AND plan_kind = 'paid';

-- ==========================================
-- 4. Modify public.entitlements
-- ==========================================

ALTER TABLE public.entitlements ADD CONSTRAINT entitlements_source_order_id_key UNIQUE (source_order_id);

-- ==========================================
-- 5. Product Seeding
-- ==========================================

DO $$
DECLARE 
  v_ps_id UUID;
BEGIN
  SELECT id INTO v_ps_id FROM public.problem_sets WHERE slug = 'oa_rescue_7d';
  
  IF v_ps_id IS NULL THEN 
    -- Ensure the problem set exists for the migration to succeed, 
    -- especially during supabase db reset where seed.sql hasn't run yet.
    INSERT INTO public.problem_sets (name, slug, set_type, target_type, duration_days, is_premium, active)
    VALUES ('7-Day OA Rescue', 'oa_rescue_7d', 'sprint', 'Product OA', 7, true, true)
    RETURNING id INTO v_ps_id;
  END IF;
  
  INSERT INTO public.products (
      code, name, product_type, price_paise, currency, duration_days, entitlement_key, problem_set_id, active
  )
  VALUES (
      'oa_rescue_7d', '7-Day OA Rescue Sprint', 'one_time', 9900, 'INR', 7, 'oa_rescue_7d', v_ps_id, true
  )
  ON CONFLICT (code) DO UPDATE SET 
      price_paise = EXCLUDED.price_paise,
      duration_days = EXCLUDED.duration_days,
      entitlement_key = EXCLUDED.entitlement_key,
      problem_set_id = EXCLUDED.problem_set_id;
END;
$$;

-- ==========================================
-- 6. RPC: process_payment_webhook_atomic
-- ==========================================

CREATE OR REPLACE FUNCTION public.process_payment_webhook_atomic(
    p_event_type TEXT,
    p_gateway_order_id TEXT,
    p_gateway_payment_id TEXT,
    p_amount_paise INTEGER,
    p_currency TEXT,
    p_gateway_event_id TEXT,
    p_payload JSONB
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    v_order_id UUID;
    v_order_amount_paise INTEGER;
    v_order_currency TEXT;
    v_order_status public.order_status_enum;
    v_user_id UUID;
    v_product_id UUID;
    v_duration_days INTEGER;
    v_entitlement_key TEXT;
    v_entitlement_id UUID;
BEGIN
    -- Only support payment.captured
    IF p_event_type != 'payment.captured' THEN
        RAISE EXCEPTION 'Unsupported event type: %', p_event_type;
    END IF;

    -- Lookup order
    SELECT o.id, o.amount_paise, o.currency, o.status, o.user_id, o.product_id, p.duration_days, p.entitlement_key
    INTO v_order_id, v_order_amount_paise, v_order_currency, v_order_status, v_user_id, v_product_id, v_duration_days, v_entitlement_key
    FROM public.orders o
    JOIN public.products p ON o.product_id = p.id
    WHERE o.gateway_order_id = p_gateway_order_id FOR UPDATE;

    IF v_order_id IS NULL THEN
        RAISE EXCEPTION 'Order not found for gateway_order_id: %', p_gateway_order_id;
    END IF;

    -- Validate amount and currency
    IF p_amount_paise != v_order_amount_paise THEN
        RAISE EXCEPTION 'Amount mismatch. Expected %, got %', v_order_amount_paise, p_amount_paise;
    END IF;

    IF p_currency != v_order_currency THEN
        RAISE EXCEPTION 'Currency mismatch. Expected %, got %', v_order_currency, p_currency;
    END IF;

    -- Idempotency check via payment_webhook_events
    -- If event already processed, just return safely
    IF EXISTS (SELECT 1 FROM public.payment_webhook_events WHERE gateway = 'razorpay' AND gateway_event_id = p_gateway_event_id) THEN
        RETURN jsonb_build_object('success', true, 'duplicate', true);
    END IF;

    -- Insert into webhook events ledger
    INSERT INTO public.payment_webhook_events (
        gateway, gateway_event_id, event_type, payload, processing_status, order_id, processed_at
    ) VALUES (
        'razorpay', p_gateway_event_id, p_event_type, p_payload, 'processed', v_order_id, now()
    );

    -- If order is already paid, just return (could happen if multiple captured webhooks fire)
    IF v_order_status = 'paid' THEN
        RETURN jsonb_build_object('success', true, 'already_paid', true);
    END IF;
    
    -- Note: Even if order is 'expired', we still process payment.captured.
    -- Update order to paid
    UPDATE public.orders
    SET status = 'paid', gateway_payment_id = p_gateway_payment_id, paid_at = now()
    WHERE id = v_order_id;

    -- Grant entitlement
    INSERT INTO public.entitlements (
        user_id, entitlement_key, source_order_id, starts_at, ends_at
    ) VALUES (
        v_user_id, v_entitlement_key, v_order_id, now(), now() + make_interval(days => v_duration_days)
    ) RETURNING id INTO v_entitlement_id;

    RETURN jsonb_build_object('success', true, 'entitlement_id', v_entitlement_id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.process_payment_webhook_atomic(TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.process_payment_webhook_atomic(TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, JSONB) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_payment_webhook_atomic(TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, JSONB) TO service_role;

-- ==========================================
-- 7. RPC: start_purchased_sprint
-- ==========================================

CREATE OR REPLACE FUNCTION public.start_purchased_sprint(p_product_id UUID)
RETURNS JSONB
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_problem_set_id UUID;
    v_entitlement_key TEXT;
    v_has_entitlement BOOLEAN;
    v_plan_id UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Map product to problem set
    SELECT problem_set_id, entitlement_key INTO v_problem_set_id, v_entitlement_key
    FROM public.products
    WHERE id = p_product_id AND active = true;

    IF v_problem_set_id IS NULL THEN
        RAISE EXCEPTION 'Invalid or inactive product';
    END IF;

    -- Check for valid entitlement
    SELECT EXISTS (
        SELECT 1 FROM public.entitlements
        WHERE user_id = v_user_id 
          AND entitlement_key = v_entitlement_key
          AND revoked_at IS NULL
          AND (ends_at IS NULL OR ends_at > now())
    ) INTO v_has_entitlement;

    IF NOT v_has_entitlement THEN
        RAISE EXCEPTION 'Active entitlement not found for product';
    END IF;

    -- Check if paid plan already exists
    SELECT id INTO v_plan_id FROM public.user_plans
    WHERE user_id = v_user_id AND product_id = p_product_id AND status = 'active' AND plan_kind = 'paid';

    IF v_plan_id IS NOT NULL THEN
        RETURN jsonb_build_object('success', true, 'plan_id', v_plan_id, 'reused', true);
    END IF;

    -- Create paid sprint plan
    INSERT INTO public.user_plans (
        user_id, status, plan_kind, product_id, started_at
    ) VALUES (
        v_user_id, 'active', 'paid', p_product_id, now()
    ) RETURNING id INTO v_plan_id;

    -- Generate tasks
    -- For MVP, we fetch up to 3 problems from the problem set
    INSERT INTO public.daily_tasks (user_id, user_plan_id, problem_id, scheduled_for, task_type, status)
    SELECT v_user_id, v_plan_id, psi.problem_id, CURRENT_DATE, COALESCE(psi.task_type, 'test'), 'pending'
    FROM public.problem_set_items psi
    WHERE psi.problem_set_id = v_problem_set_id
    ORDER BY psi.position ASC
    LIMIT 3;

    RETURN jsonb_build_object('success', true, 'plan_id', v_plan_id, 'reused', false);
END;
$$;

GRANT EXECUTE ON FUNCTION public.start_purchased_sprint(UUID) TO authenticated;

-- ==========================================
-- 8. RPC: get_purchase_status
-- ==========================================

CREATE OR REPLACE FUNCTION public.get_purchase_status(p_client_request_id UUID)
RETURNS JSONB
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_order_id UUID;
    v_status public.order_status_enum;
    v_entitlement_id UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT id, status INTO v_order_id, v_status
    FROM public.orders
    WHERE client_request_id = p_client_request_id AND user_id = v_user_id;

    IF v_order_id IS NULL THEN
        RAISE EXCEPTION 'Order not found or unauthorized';
    END IF;

    SELECT id INTO v_entitlement_id
    FROM public.entitlements
    WHERE source_order_id = v_order_id;

    RETURN jsonb_build_object(
        'order_status', v_status,
        'entitlement_id', v_entitlement_id
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_purchase_status(UUID) TO authenticated;
