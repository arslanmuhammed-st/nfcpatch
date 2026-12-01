-- ============================================================================
-- NFCPATCH v2 Multi-Card Platform Migration
-- Safe & idempotent: upgrades existing v1 schema without breaking existing rows.
-- Run in Supabase SQL Editor.
-- ============================================================================

-- Ensure pgcrypto is enabled for gen_random_bytes()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Upgrade `products` table with multi-card columns
-- ----------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS card_type text NOT NULL DEFAULT 'google_review';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS target_url text;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS card_payload jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Ensure existing rows have valid non-null defaults
UPDATE public.products
SET card_type = 'google_review'
WHERE card_type IS NULL OR card_type = '';

UPDATE public.products
SET card_payload = '{}'::jsonb
WHERE card_payload IS NULL;

-- Idempotent check constraint for allowed card_type values
ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_card_type_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_card_type_check
  CHECK (
    card_type IN (
      'google_review',
      'instagram',
      'whatsapp',
      'iban',
      'sahibinden',
      'multi_link'
    )
  );

-- ----------------------------------------------------------------------------
-- 2. Upgrade `businesses` table with customer portal `access_token`
-- ----------------------------------------------------------------------------
-- Allow non-Google businesses to have optional google_review_url
ALTER TABLE public.businesses
  ALTER COLUMN google_review_url DROP NOT NULL;

ALTER TABLE public.businesses
  ALTER COLUMN google_review_url SET DEFAULT '';

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS access_token text DEFAULT encode(gen_random_bytes(8), 'hex');

-- Backfill access_token for all existing rows
UPDATE public.businesses
SET access_token = encode(gen_random_bytes(8), 'hex')
WHERE access_token IS NULL OR access_token = '';

ALTER TABLE public.businesses
  ALTER COLUMN access_token SET DEFAULT encode(gen_random_bytes(8), 'hex');

ALTER TABLE public.businesses
  ALTER COLUMN access_token SET NOT NULL;

-- Unique constraint / index on access_token
CREATE UNIQUE INDEX IF NOT EXISTS idx_businesses_access_token_unique
  ON public.businesses (access_token);

-- ----------------------------------------------------------------------------
-- 3. Row Level Security (RLS) for /r/[code], /c/[code], and /b/[token]
-- ----------------------------------------------------------------------------
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_events ENABLE ROW LEVEL SECURITY;

-- Public (anon) read access for redirects, mobile card views, and passwordless business portal
DROP POLICY IF EXISTS "Allow anon select on businesses" ON public.businesses;
CREATE POLICY "Allow anon select on businesses"
  ON public.businesses
  FOR SELECT
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Allow anon select on products" ON public.products;
CREATE POLICY "Allow anon select on products"
  ON public.products
  FOR SELECT
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Allow anon select on scan_events" ON public.scan_events;
CREATE POLICY "Allow anon select on scan_events"
  ON public.scan_events
  FOR SELECT
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Allow anon insert on scan_events" ON public.scan_events;
CREATE POLICY "Allow anon insert on scan_events"
  ON public.scan_events
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Authenticated admin full access
DROP POLICY IF EXISTS "Allow authenticated full access on businesses" ON public.businesses;
CREATE POLICY "Allow authenticated full access on businesses"
  ON public.businesses
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated full access on products" ON public.products;
CREATE POLICY "Allow authenticated full access on products"
  ON public.products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated full access on scan_events" ON public.scan_events;
CREATE POLICY "Allow authenticated full access on scan_events"
  ON public.scan_events
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 4. Performance Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_status_created
  ON public.products (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_card_type
  ON public.products (card_type);

CREATE INDEX IF NOT EXISTS idx_products_business_id
  ON public.products (business_id);

CREATE INDEX IF NOT EXISTS idx_scan_events_product_created
  ON public.scan_events (product_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_scan_events_created_at_source
  ON public.scan_events (created_at DESC, source);

CREATE INDEX IF NOT EXISTS idx_businesses_business_name
  ON public.businesses (business_name);

-- ----------------------------------------------------------------------------
-- 5. RPC: get_dashboard_metrics() with card_type breakdown
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_dashboard_metrics();

CREATE OR REPLACE FUNCTION public.get_dashboard_metrics()
RETURNS TABLE (
  total_products bigint,
  active_products bigint,
  unassigned_products bigint,
  disabled_products bigint,
  total_scans bigint,
  qr_scans bigint,
  nfc_scans bigint,
  google_review_count bigint,
  instagram_count bigint,
  whatsapp_count bigint,
  iban_count bigint,
  sahibinden_count bigint,
  multi_link_count bigint,
  card_type_breakdown jsonb
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH product_counts AS (
    SELECT
      count(*)::bigint AS total_products,
      count(*) FILTER (WHERE status = 'active')::bigint AS active_products,
      count(*) FILTER (WHERE status = 'unassigned')::bigint AS unassigned_products,
      count(*) FILTER (WHERE status = 'disabled')::bigint AS disabled_products,
      count(*) FILTER (WHERE card_type = 'google_review')::bigint AS google_review_count,
      count(*) FILTER (WHERE card_type = 'instagram')::bigint AS instagram_count,
      count(*) FILTER (WHERE card_type = 'whatsapp')::bigint AS whatsapp_count,
      count(*) FILTER (WHERE card_type = 'iban')::bigint AS iban_count,
      count(*) FILTER (WHERE card_type = 'sahibinden')::bigint AS sahibinden_count,
      count(*) FILTER (WHERE card_type = 'multi_link')::bigint AS multi_link_count
    FROM public.products
  ),
  scan_counts AS (
    SELECT
      count(*)::bigint AS total_scans,
      count(*) FILTER (WHERE source = 'qr')::bigint AS qr_scans,
      count(*) FILTER (WHERE source = 'nfc')::bigint AS nfc_scans
    FROM public.scan_events
  )
  SELECT
    p.total_products,
    p.active_products,
    p.unassigned_products,
    p.disabled_products,
    s.total_scans,
    s.qr_scans,
    s.nfc_scans,
    p.google_review_count,
    p.instagram_count,
    p.whatsapp_count,
    p.iban_count,
    p.sahibinden_count,
    p.multi_link_count,
    jsonb_build_object(
      'google_review', p.google_review_count,
      'instagram', p.instagram_count,
      'whatsapp', p.whatsapp_count,
      'iban', p.iban_count,
      'sahibinden', p.sahibinden_count,
      'multi_link', p.multi_link_count
    ) AS card_type_breakdown
  FROM product_counts p
  CROSS JOIN scan_counts s;
$$;

REVOKE ALL ON FUNCTION public.get_dashboard_metrics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_dashboard_metrics() TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. RPC: get_daily_scan_breakdown(days_back)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_daily_scan_breakdown(days_back integer DEFAULT 7)
RETURNS TABLE (
  scan_date date,
  qr_count bigint,
  nfc_count bigint,
  unknown_count bigint,
  total_count bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH clamped AS (
    SELECT GREATEST(1, LEAST(COALESCE(days_back, 7), 30)) AS n
  ),
  days AS (
    SELECT generate_series(
      (CURRENT_DATE - ((SELECT n FROM clamped) - 1)),
      CURRENT_DATE,
      interval '1 day'
    )::date AS day
  ),
  agg AS (
    SELECT
      (created_at AT TIME ZONE 'UTC')::date AS day,
      count(*) FILTER (WHERE source = 'qr')::bigint AS qr_count,
      count(*) FILTER (WHERE source = 'nfc')::bigint AS nfc_count,
      count(*) FILTER (WHERE source NOT IN ('qr', 'nfc'))::bigint AS unknown_count,
      count(*)::bigint AS total_count
    FROM public.scan_events
    WHERE created_at >= (CURRENT_DATE - ((SELECT n FROM clamped) - 1))::timestamptz
    GROUP BY 1
  )
  SELECT
    d.day AS scan_date,
    COALESCE(a.qr_count, 0)::bigint AS qr_count,
    COALESCE(a.nfc_count, 0)::bigint AS nfc_count,
    COALESCE(a.unknown_count, 0)::bigint AS unknown_count,
    COALESCE(a.total_count, 0)::bigint AS total_count
  FROM days d
  LEFT JOIN agg a ON a.day = d.day
  ORDER BY d.day ASC;
$$;

REVOKE ALL ON FUNCTION public.get_daily_scan_breakdown(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_daily_scan_breakdown(integer) TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. RPC: get_business_directory_stats() with per-card-type counts
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_business_directory_stats();

CREATE OR REPLACE FUNCTION public.get_business_directory_stats()
RETURNS TABLE (
  business_id uuid,
  card_count bigint,
  active_card_count bigint,
  total_scans bigint,
  qr_scans bigint,
  nfc_scans bigint,
  card_type_counts jsonb
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH card_agg AS (
    SELECT
      p.business_id,
      count(*)::bigint AS card_count,
      count(*) FILTER (WHERE p.status = 'active')::bigint AS active_card_count,
      jsonb_build_object(
        'google_review', count(*) FILTER (WHERE p.card_type = 'google_review'),
        'instagram', count(*) FILTER (WHERE p.card_type = 'instagram'),
        'whatsapp', count(*) FILTER (WHERE p.card_type = 'whatsapp'),
        'iban', count(*) FILTER (WHERE p.card_type = 'iban'),
        'sahibinden', count(*) FILTER (WHERE p.card_type = 'sahibinden'),
        'multi_link', count(*) FILTER (WHERE p.card_type = 'multi_link')
      ) AS card_type_counts
    FROM public.products p
    WHERE p.business_id IS NOT NULL
    GROUP BY p.business_id
  ),
  scan_agg AS (
    SELECT
      p.business_id,
      count(se.id)::bigint AS total_scans,
      count(se.id) FILTER (WHERE se.source = 'qr')::bigint AS qr_scans,
      count(se.id) FILTER (WHERE se.source = 'nfc')::bigint AS nfc_scans
    FROM public.products p
    JOIN public.scan_events se ON se.product_id = p.id
    WHERE p.business_id IS NOT NULL
    GROUP BY p.business_id
  )
  SELECT
    b.id AS business_id,
    COALESCE(c.card_count, 0)::bigint AS card_count,
    COALESCE(c.active_card_count, 0)::bigint AS active_card_count,
    COALESCE(s.total_scans, 0)::bigint AS total_scans,
    COALESCE(s.qr_scans, 0)::bigint AS qr_scans,
    COALESCE(s.nfc_scans, 0)::bigint AS nfc_scans,
    COALESCE(
      c.card_type_counts,
      '{"google_review":0,"instagram":0,"whatsapp":0,"iban":0,"sahibinden":0,"multi_link":0}'::jsonb
    ) AS card_type_counts
  FROM public.businesses b
  LEFT JOIN card_agg c ON c.business_id = b.id
  LEFT JOIN scan_agg s ON s.business_id = b.id;
$$;

REVOKE ALL ON FUNCTION public.get_business_directory_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_business_directory_stats() TO authenticated;

-- Refresh planner statistics
ANALYZE public.businesses;
ANALYZE public.products;
ANALYZE public.scan_events;
