-- Migration 002: Commerce
-- Generates the core tables for the B2C monetization engine, products, and entitlements.

-- Enums for Commerce
CREATE TYPE product_type_enum AS ENUM ('subscription', 'one_time');
CREATE TYPE order_status_enum AS ENUM ('created', 'paid', 'failed', 'refunded', 'cancelled');
CREATE TYPE subscription_status_enum AS ENUM ('active', 'paused', 'cancelled', 'expired');
CREATE TYPE payment_gateway_enum AS ENUM ('cashfree', 'razorpay');
CREATE TYPE webhook_processing_status_enum AS ENUM ('pending', 'processed', 'failed');

-- Products
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL, -- e.g., "pro_monthly", "oa_rescue_7d"
    name TEXT NOT NULL,
    product_type product_type_enum NOT NULL,
    price_inr NUMERIC(10, 2) CHECK (price_inr >= 0) NOT NULL,
    duration_days INTEGER CHECK (duration_days > 0),
    active BOOLEAN DEFAULT TRUE,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Orders
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    gateway payment_gateway_enum NOT NULL,
    gateway_order_id TEXT UNIQUE NOT NULL,
    gateway_payment_id TEXT UNIQUE, -- Nullable until paid
    amount_inr NUMERIC(10, 2) CHECK (amount_inr >= 0) NOT NULL,
    currency TEXT DEFAULT 'INR',
    status order_status_enum DEFAULT 'created' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    paid_at TIMESTAMP WITH TIME ZONE
);

-- Subscriptions
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    gateway_subscription_id TEXT UNIQUE NOT NULL,
    status subscription_status_enum DEFAULT 'active' NOT NULL,
    current_period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    current_period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Entitlements
CREATE TABLE entitlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    entitlement_key TEXT NOT NULL, -- e.g., "pro", "oa_rescue_7d"
    source_order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    starts_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    ends_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CHECK (ends_at IS NULL OR ends_at > starts_at)
);

-- Payment Webhook Events (Ledger for Idempotency)
CREATE TABLE payment_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gateway payment_gateway_enum NOT NULL,
    gateway_event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    received_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    processed_at TIMESTAMP WITH TIME ZONE,
    processing_status webhook_processing_status_enum DEFAULT 'pending',
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    error_message TEXT,
    UNIQUE (gateway, gateway_event_id)
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_webhook_events ENABLE ROW LEVEL SECURITY;

-- Explicitly revoke direct DML access to enforce webhook/edge function usage
REVOKE INSERT, UPDATE, DELETE ON public.products FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.orders FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.subscriptions FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.entitlements FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.payment_webhook_events FROM authenticated, anon;

-- Products: Anyone can read active products
CREATE POLICY "Anyone can view active products" ON products FOR SELECT TO authenticated USING (active = true);

-- Orders: Client can view own orders. NO CLIENT INSERTS/UPDATES. 
-- Creation of orders happens via secure Edge Function. Webhooks handle updates.
CREATE POLICY "Users can view own orders" ON orders FOR SELECT USING (auth.uid() = user_id);

-- Subscriptions: Client can view own subscriptions. NO CLIENT INSERTS/UPDATES.
CREATE POLICY "Users can view own subscriptions" ON subscriptions FOR SELECT USING (auth.uid() = user_id);

-- Entitlements: Client can view own entitlements. NO CLIENT INSERTS/UPDATES.
CREATE POLICY "Users can view own entitlements" ON entitlements FOR SELECT USING (auth.uid() = user_id);

-- Payment Webhook Events: No client access whatsoever.
-- (No policies created, so it defaults to deny all for clients)

