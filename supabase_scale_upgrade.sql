-- ============================================================================
-- NFCPATCH Scale & Performance Upgrade Migration
-- Run this script in Supabase SQL Editor.
-- Safe & idempotent: uses IF NOT EXISTS / CREATE OR REPLACE throughout.
-- ============================================================================

-- 1. Performance Indexes
-- Composite index for paginated, status-filtered inventory views ordered by newest
CREATE INDEX IF NOT EXISTS idx_products_status_created_at
  ON public.products (status, created_at DESC);

-- Foreign-key index for fast joins and business-scoped product counts/updates
CREATE INDEX IF NOT EXISTS idx_products_business_id
  ON public.products (business_id);

-- Composite index for per-product scan counts and chronological scan history
CREATE INDEX IF NOT EXISTS idx_scan_events_product_id_created_at
  ON public.scan_events (product_id, created_at DESC);

-- Composite index for recent scan feeds and 7-day QR vs NFC analytics breakdown
CREATE INDEX IF NOT EXISTS idx_scan_events_created_at_source
  ON public.scan_events (created_at DESC, source);

-- Index for fast alphabetical listing and business name search
CREATE INDEX IF NOT EXISTS idx_businesses_business_name
  ON public.businesses (business_name);

-- 2. Lightweight Dashboard Metrics RPC
-- Returns all core KPI counts in a single database round-trip without transferring rows.
CREATE OR REPLACE FUNCTION public.get_dashboard_metrics()
RETURNS TABLE (
  total_products bigint,
  active_products bigint,
  unassigned_products bigint,
  disabled_products bigint,
  total_scans bigint,
  qr_scans bigint,
  nfc_scans bigint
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
      count(*) FILTER (WHERE status = 'disabled')::bigint AS disabled_products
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
    s.nfc_scans
  FROM product_counts p
  CROSS JOIN scan_counts s;
$$;

REVOKE ALL ON FUNCTION public.get_dashboard_metrics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_dashboard_metrics() TO authenticated;

-- 3. Lightweight 7-Day QR vs NFC Breakdown RPC (optional accelerator for StatsOverview)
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

-- 4. Lightweight Business Directory Aggregator RPC (avoids transferring scan rows to client)
CREATE OR REPLACE FUNCTION public.get_business_directory_stats()
RETURNS TABLE (
  business_id uuid,
  card_count bigint,
  active_card_count bigint,
  total_scans bigint,
  qr_scans bigint,
  nfc_scans bigint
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
      count(*) FILTER (WHERE p.status = 'active')::bigint AS active_card_count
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
    COALESCE(s.nfc_scans, 0)::bigint AS nfc_scans
  FROM public.businesses b
  LEFT JOIN card_agg c ON c.business_id = b.id
  LEFT JOIN scan_agg s ON s.business_id = b.id;
$$;

REVOKE ALL ON FUNCTION public.get_business_directory_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_business_directory_stats() TO authenticated;

-- Refresh planner statistics immediately
ANALYZE public.businesses;
ANALYZE public.products;
ANALYZE public.scan_events;
