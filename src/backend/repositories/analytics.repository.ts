import type { SupabaseClient } from '@supabase/supabase-js'
import { ALL_CARD_TYPES } from '@shared/constants'
import {
  CardTypeBreakdown,
  DailyScanPoint,
  DashboardMetrics,
  PortalProductStat,
  PortalScanItem,
  ProductScanCounts,
  ProductScanSummary,
  ScanEvent,
  ScanSource,
  createEmptyCardTypeBreakdown,
} from '@shared/types'

function buildDaysSkeleton(daysCount: number): DailyScanPoint[] {
  const days: DailyScanPoint[] = []
  const now = new Date()
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)
    )
    const iso = d.toISOString().slice(0, 10)
    const label = d.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'short',
      timeZone: 'UTC',
    })
    days.push({ date: iso, label, qr: 0, nfc: 0, unknown: 0, total: 0 })
  }
  return days
}

function parseCardTypeBreakdown(row: Record<string, unknown>): CardTypeBreakdown {
  const breakdown = createEmptyCardTypeBreakdown()
  const jsonObj = row.card_type_breakdown as
    | Record<string, unknown>
    | null
    | undefined

  if (jsonObj && typeof jsonObj === 'object') {
    for (const ct of ALL_CARD_TYPES) {
      breakdown[ct] = Number(jsonObj[ct]) || 0
    }
    return breakdown
  }

  breakdown.google_review = Number(row.google_review_count) || 0
  breakdown.instagram = Number(row.instagram_count) || 0
  breakdown.whatsapp = Number(row.whatsapp_count) || 0
  breakdown.iban = Number(row.iban_count) || 0
  breakdown.sahibinden = Number(row.sahibinden_count) || 0
  breakdown.multi_link = Number(row.multi_link_count) || 0
  return breakdown
}

export async function insertScanEvent(
  supabase: SupabaseClient,
  input: {
    productId: string
    source: ScanSource
    userAgent: string | null
  }
): Promise<void> {
  await supabase.from('scan_events').insert({
    product_id: input.productId,
    source: input.source,
    user_agent: input.userAgent,
  })
}

export async function getDashboardMetrics(
  supabase: SupabaseClient
): Promise<DashboardMetrics> {
  const rpcRes = await supabase.rpc('get_dashboard_metrics')

  if (!rpcRes.error && rpcRes.data) {
    const row = (
      Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data
    ) as Record<string, unknown> | undefined

    if (row && typeof row.total_products !== 'undefined') {
      const hasV2Breakdown =
        typeof row.card_type_breakdown !== 'undefined' ||
        typeof row.google_review_count !== 'undefined'

      let breakdown = createEmptyCardTypeBreakdown()
      if (hasV2Breakdown) {
        breakdown = parseCardTypeBreakdown(row)
      } else {
        const typeCounts = await Promise.all(
          ALL_CARD_TYPES.map((ct) =>
            supabase
              .from('products')
              .select('id', { count: 'exact', head: true })
              .eq('card_type', ct)
          )
        )
        let anySupported = false
        ALL_CARD_TYPES.forEach((ct, idx) => {
          if (!typeCounts[idx].error) {
            anySupported = true
            breakdown[ct] = typeCounts[idx].count ?? 0
          }
        })
        if (!anySupported) {
          breakdown.google_review = Number(row.total_products) || 0
        }
      }

      return {
        total_products: Number(row.total_products) || 0,
        active_products: Number(row.active_products) || 0,
        unassigned_products: Number(row.unassigned_products) || 0,
        disabled_products: Number(row.disabled_products) || 0,
        total_scans: Number(row.total_scans) || 0,
        qr_scans: Number(row.qr_scans) || 0,
        nfc_scans: Number(row.nfc_scans) || 0,
        card_type_breakdown: breakdown,
      }
    }
  }

  // Fallback exact count queries
  const [
    totalProdRes,
    activeProdRes,
    unassignedProdRes,
    disabledProdRes,
    totalScanRes,
    qrScanRes,
    nfcScanRes,
    ...typeCountRes
  ] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active'),
    supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'unassigned'),
    supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'disabled'),
    supabase.from('scan_events').select('id', { count: 'exact', head: true }),
    supabase
      .from('scan_events')
      .select('id', { count: 'exact', head: true })
      .eq('source', 'qr'),
    supabase
      .from('scan_events')
      .select('id', { count: 'exact', head: true })
      .eq('source', 'nfc'),
    ...ALL_CARD_TYPES.map((ct) =>
      supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('card_type', ct)
    ),
  ])

  const breakdown = createEmptyCardTypeBreakdown()
  let anyTypeOk = false
  ALL_CARD_TYPES.forEach((ct, idx) => {
    if (!typeCountRes[idx].error) {
      anyTypeOk = true
      breakdown[ct] = typeCountRes[idx].count ?? 0
    }
  })
  if (!anyTypeOk) {
    breakdown.google_review = totalProdRes.count ?? 0
  }

  return {
    total_products: totalProdRes.count ?? 0,
    active_products: activeProdRes.count ?? 0,
    unassigned_products: unassignedProdRes.count ?? 0,
    disabled_products: disabledProdRes.count ?? 0,
    total_scans: totalScanRes.count ?? 0,
    qr_scans: qrScanRes.count ?? 0,
    nfc_scans: nfcScanRes.count ?? 0,
    card_type_breakdown: breakdown,
  }
}

export async function getDailyScanBreakdown(
  supabase: SupabaseClient,
  daysCount: 7 | 30
): Promise<DailyScanPoint[]> {
  const dailyRpc = await supabase.rpc('get_daily_scan_breakdown', {
    days_back: daysCount,
  })

  if (
    !dailyRpc.error &&
    Array.isArray(dailyRpc.data) &&
    dailyRpc.data.length > 0
  ) {
    return dailyRpc.data.map(
      (row: {
        scan_date: string
        qr_count: number | string
        nfc_count: number | string
        unknown_count: number | string
        total_count: number | string
      }) => {
        const d = new Date(`${row.scan_date}T00:00:00Z`)
        const label = d.toLocaleDateString('tr-TR', {
          day: '2-digit',
          month: 'short',
          timeZone: 'UTC',
        })
        return {
          date: row.scan_date,
          label,
          qr: Number(row.qr_count) || 0,
          nfc: Number(row.nfc_count) || 0,
          unknown: Number(row.unknown_count) || 0,
          total: Number(row.total_count) || 0,
        }
      }
    )
  }

  const skeleton = buildDaysSkeleton(daysCount)
  const sinceIso = `${skeleton[0].date}T00:00:00.000Z`
  const { data: recentWindow } = await supabase
    .from('scan_events')
    .select('source, created_at')
    .gte('created_at', sinceIso)
    .order('created_at', { ascending: false })
    .limit(4000)

  if (recentWindow) {
    const map = new Map<string, DailyScanPoint>(
      skeleton.map((day) => [day.date, { ...day }])
    )
    for (const ev of recentWindow as { source: string; created_at: string }[]) {
      const key = ev.created_at.slice(0, 10)
      const bucket = map.get(key)
      if (bucket) {
        bucket.total += 1
        if (ev.source === 'qr') bucket.qr += 1
        else if (ev.source === 'nfc') bucket.nfc += 1
        else bucket.unknown += 1
      }
    }
    return Array.from(map.values())
  }

  return skeleton
}

export async function getRecentScans(
  supabase: SupabaseClient,
  limit = 10
): Promise<ScanEvent[]> {
  const { data, error } = await supabase
    .from('scan_events')
    .select(
      `
      id,
      product_id,
      source,
      user_agent,
      created_at,
      products (
        id,
        product_code,
        display_code,
        card_type,
        business_id,
        businesses (
          id,
          business_name
        )
      )
    `
    )
    .order('created_at', { ascending: false })
    .limit(limit)

  if (!error && data) {
    return data as unknown as ScanEvent[]
  }

  const { data: legacy } = await supabase
    .from('scan_events')
    .select(
      `
      id,
      product_id,
      source,
      user_agent,
      created_at,
      products (
        id,
        product_code,
        display_code,
        business_id,
        businesses (
          id,
          business_name
        )
      )
    `
    )
    .order('created_at', { ascending: false })
    .limit(limit)

  return (legacy as unknown as ScanEvent[]) || []
}

export async function getScanCountsForProductIds(
  supabase: SupabaseClient,
  productIds: string[]
): Promise<Record<string, ProductScanCounts>> {
  if (productIds.length === 0) return {}

  const { data } = await supabase
    .from('scan_events')
    .select('product_id, source')
    .in('product_id', productIds)
    .limit(5000)

  const counts: Record<string, ProductScanCounts> = {}
  if (data) {
    for (const ev of data as { product_id: string; source: string }[]) {
      if (!counts[ev.product_id]) {
        counts[ev.product_id] = { qr: 0, nfc: 0, total: 0 }
      }
      counts[ev.product_id].total += 1
      if (ev.source === 'qr') counts[ev.product_id].qr += 1
      else if (ev.source === 'nfc') counts[ev.product_id].nfc += 1
    }
  }
  return counts
}

export async function getProductScanSummary(
  supabase: SupabaseClient,
  productId: string
): Promise<ProductScanSummary> {
  const { data } = await supabase
    .from('scan_events')
    .select('source, created_at')
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .limit(2000)

  let qr = 0
  let nfc = 0
  let lastActivity: string | null = null
  const rows = (data as { source: string; created_at: string }[]) || []

  for (const ev of rows) {
    if (!lastActivity) lastActivity = ev.created_at
    if (ev.source === 'qr') qr += 1
    else if (ev.source === 'nfc') nfc += 1
  }

  return {
    qr,
    nfc,
    total: rows.length,
    lastActivity,
  }
}

export async function getPortalScansForProducts(
  supabase: SupabaseClient,
  productIds: string[]
): Promise<{
  totalScans: number
  qrScans: number
  nfcScans: number
  perProductStats: Record<string, PortalProductStat>
  recentScans: PortalScanItem[]
}> {
  if (productIds.length === 0) {
    return {
      totalScans: 0,
      qrScans: 0,
      nfcScans: 0,
      perProductStats: {},
      recentScans: [],
    }
  }

  const [scansRes, recentRes] = await Promise.all([
    supabase
      .from('scan_events')
      .select('id, product_id, source, created_at')
      .in('product_id', productIds)
      .order('created_at', { ascending: false })
      .limit(5000),
    supabase
      .from('scan_events')
      .select('id, product_id, source, created_at')
      .in('product_id', productIds)
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const allScans = (scansRes.data || []) as PortalScanItem[]
  const recentScans = (recentRes.data || []) as PortalScanItem[]

  let totalScans = 0
  let qrScans = 0
  let nfcScans = 0
  const perProductStats: Record<string, PortalProductStat> = {}

  for (const ev of allScans) {
    totalScans += 1
    if (ev.source === 'qr') qrScans += 1
    else if (ev.source === 'nfc') nfcScans += 1

    const current = perProductStats[ev.product_id] || {
      total: 0,
      qr: 0,
      nfc: 0,
      lastScanAt: null,
    }
    current.total += 1
    if (ev.source === 'qr') current.qr += 1
    else if (ev.source === 'nfc') current.nfc += 1
    if (!current.lastScanAt) {
      current.lastScanAt = ev.created_at
    }
    perProductStats[ev.product_id] = current
  }

  return {
    totalScans,
    qrScans,
    nfcScans,
    perProductStats,
    recentScans,
  }
}
