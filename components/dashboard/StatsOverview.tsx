'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  ALL_CARD_TYPES,
  Business,
  BusinessDirectoryStat,
  CardType,
  CardTypeBreakdown,
  DashboardMetrics,
  DailyScanPoint,
  ProductStatus,
  ScanEvent,
  createEmptyCardTypeBreakdown,
} from '@/types/database'
import { CARD_TYPE_META } from '@/utils/cards'
import { CardTypeBadge, CardTypeIcon } from './shared'
import {
  StatCard,
  EmptyState,
  Skeleton,
  InitialAvatar,
} from '@/components/ui/primitives'
import {
  Package,
  CheckCircle2,
  Clock,
  BarChart3,
  QrCode,
  Wifi,
  Activity,
  TrendingUp,
  Layers,
  Building2,
  ArrowRight,
} from 'lucide-react'

interface StatsOverviewProps {
  supabase: SupabaseClient
  refreshKey: number
  optimisticDelta?: Partial<DashboardMetrics>
  activeCardTypeFilter?: 'all' | CardType
  businesses?: Business[]
  onMetricsLoaded?: (metrics: DashboardMetrics) => void
  onSelectStatus?: (status: 'all' | ProductStatus) => void
  onSelectCardType?: (cardType: 'all' | CardType) => void
  onOpenBusinesses?: () => void
}

const EMPTY_METRICS: DashboardMetrics = {
  total_products: 0,
  active_products: 0,
  unassigned_products: 0,
  disabled_products: 0,
  total_scans: 0,
  qr_scans: 0,
  nfc_scans: 0,
  card_type_breakdown: createEmptyCardTypeBreakdown(),
}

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

const StatsOverview = React.memo(function StatsOverview({
  supabase,
  refreshKey,
  optimisticDelta,
  activeCardTypeFilter = 'all',
  businesses = [],
  onMetricsLoaded,
  onSelectStatus,
  onSelectCardType,
  onOpenBusinesses,
}: StatsOverviewProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics>(EMPTY_METRICS)
  const [chartDays, setChartDays] = useState<7 | 30>(7)
  const [dailyScans, setDailyScans] = useState<DailyScanPoint[]>(() =>
    buildDaysSkeleton(7)
  )
  const [recentScans, setRecentScans] = useState<ScanEvent[]>([])
  const [topBizStats, setTopBizStats] = useState<
    (BusinessDirectoryStat & { name: string; city: string })[]
  >([])
  const [loading, setLoading] = useState(true)
  const [chartLoading, setChartLoading] = useState(false)
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)

  const loadMetrics = useCallback(async () => {
    try {
      const rpcRes = await supabase.rpc('get_dashboard_metrics')
      let resolvedMetrics: DashboardMetrics | null = null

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

          resolvedMetrics = {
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

      if (!resolvedMetrics) {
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
          supabase
            .from('scan_events')
            .select('id', { count: 'exact', head: true }),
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

        resolvedMetrics = {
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

      setMetrics(resolvedMetrics)
      onMetricsLoaded?.(resolvedMetrics)
    } catch {
      // keep previous metrics on transient error
    }
  }, [supabase, onMetricsLoaded])

  const loadDailySeries = useCallback(
    async (daysCount: 7 | 30) => {
      setChartLoading(true)
      try {
        const dailyRpc = await supabase.rpc('get_daily_scan_breakdown', {
          days_back: daysCount,
        })

        if (
          !dailyRpc.error &&
          Array.isArray(dailyRpc.data) &&
          dailyRpc.data.length > 0
        ) {
          const mapped: DailyScanPoint[] = dailyRpc.data.map(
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
          setDailyScans(mapped)
        } else {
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
            for (const ev of recentWindow as {
              source: string
              created_at: string
            }[]) {
              const key = ev.created_at.slice(0, 10)
              const bucket = map.get(key)
              if (bucket) {
                bucket.total += 1
                if (ev.source === 'qr') bucket.qr += 1
                else if (ev.source === 'nfc') bucket.nfc += 1
                else bucket.unknown += 1
              }
            }
            setDailyScans(Array.from(map.values()))
          }
        }
      } catch {
        // preserve prior series
      } finally {
        setChartLoading(false)
      }
    },
    [supabase]
  )

  const loadRecentAndTopBusinesses = useCallback(async () => {
    try {
      const { data: recentData, error: recentErr } = await supabase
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
        .limit(10)

      if (!recentErr && recentData) {
        setRecentScans(recentData as unknown as ScanEvent[])
      } else {
        const { data: legacyRecent } = await supabase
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
          .limit(10)
        if (legacyRecent) {
          setRecentScans(legacyRecent as unknown as ScanEvent[])
        }
      }

      // Derive real most-active businesses from existing RPC
      const bizRpc = await supabase.rpc('get_business_directory_stats')
      if (!bizRpc.error && Array.isArray(bizRpc.data)) {
        const bizById = new Map(businesses.map((b) => [b.id, b]))
        const ranked = (
          bizRpc.data as {
            business_id: string
            card_count: number | string
            active_card_count: number | string
            total_scans: number | string
            qr_scans: number | string
            nfc_scans: number | string
          }[]
        )
          .map((row) => {
            const match = bizById.get(row.business_id)
            return {
              business_id: row.business_id,
              name: match?.business_name || '',
              city: match?.city || 'İzmir',
              card_count: Number(row.card_count) || 0,
              active_card_count: Number(row.active_card_count) || 0,
              total_scans: Number(row.total_scans) || 0,
              qr_scans: Number(row.qr_scans) || 0,
              nfc_scans: Number(row.nfc_scans) || 0,
              card_type_counts: createEmptyCardTypeBreakdown(),
            }
          })
          .filter((item) => item.name.length > 0 && item.card_count > 0)
          .sort(
            (a, b) =>
              b.total_scans - a.total_scans ||
              b.active_card_count - a.active_card_count
          )
          .slice(0, 5)
        setTopBizStats(ranked)
      }
    } catch {
      // ignore transient error
    }
  }, [supabase, businesses])

  useEffect(() => {
    let active = true
    ;(async () => {
      await Promise.all([
        loadMetrics(),
        loadDailySeries(chartDays),
        loadRecentAndTopBusinesses(),
      ])
      if (active) setLoading(false)
    })()
    return () => {
      active = false
    }
  }, [
    refreshKey,
    chartDays,
    loadMetrics,
    loadDailySeries,
    loadRecentAndTopBusinesses,
  ])

  const effectiveMetrics = useMemo<DashboardMetrics>(() => {
    if (!optimisticDelta) return metrics
    return {
      total_products: Math.max(
        0,
        metrics.total_products + (optimisticDelta.total_products ?? 0)
      ),
      active_products: Math.max(
        0,
        metrics.active_products + (optimisticDelta.active_products ?? 0)
      ),
      unassigned_products: Math.max(
        0,
        metrics.unassigned_products + (optimisticDelta.unassigned_products ?? 0)
      ),
      disabled_products: Math.max(
        0,
        metrics.disabled_products + (optimisticDelta.disabled_products ?? 0)
      ),
      total_scans: Math.max(
        0,
        metrics.total_scans + (optimisticDelta.total_scans ?? 0)
      ),
      qr_scans: Math.max(0, metrics.qr_scans + (optimisticDelta.qr_scans ?? 0)),
      nfc_scans: Math.max(
        0,
        metrics.nfc_scans + (optimisticDelta.nfc_scans ?? 0)
      ),
      card_type_breakdown: metrics.card_type_breakdown,
    }
  }, [metrics, optimisticDelta])

  const activationRate = useMemo(() => {
    if (effectiveMetrics.total_products === 0) return 0
    return Math.round(
      (effectiveMetrics.active_products / effectiveMetrics.total_products) * 100
    )
  }, [effectiveMetrics.active_products, effectiveMetrics.total_products])

  const sourceBreakdown = useMemo(() => {
    const total = effectiveMetrics.qr_scans + effectiveMetrics.nfc_scans
    if (total === 0) return { qrPct: 0, nfcPct: 0, hasData: false }
    const qrPct = Math.round((effectiveMetrics.qr_scans / total) * 100)
    return { qrPct, nfcPct: 100 - qrPct, hasData: true }
  }, [effectiveMetrics.qr_scans, effectiveMetrics.nfc_scans])

  const periodSummary = useMemo(() => {
    let qr = 0
    let nfc = 0
    let total = 0
    let maxTotal = 0
    for (const d of dailyScans) {
      qr += d.qr
      nfc += d.nfc
      total += d.total
      if (d.total > maxTotal) maxTotal = d.total
    }
    const yMax = Math.max(4, Math.ceil(maxTotal / 2) * 2)
    return { qr, nfc, total, maxTotal, yMax }
  }, [dailyScans])

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[132px] rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Skeleton className="lg:col-span-7 h-[320px] rounded-2xl" />
          <Skeleton className="lg:col-span-5 h-[320px] rounded-2xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* 1. Equal-Height 4-Column KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Toplam Stok"
          value={effectiveMetrics.total_products}
          tone="neutral"
          icon={<Package className="w-4 h-4" />}
          onClick={() => onSelectStatus?.('all')}
          sublabel={
            <div className="flex items-center justify-between gap-2">
              <span>Aktiflik oranı</span>
              <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                %{activationRate}
              </span>
            </div>
          }
        />

        <StatCard
          label="Aktif Kartlar"
          value={effectiveMetrics.active_products}
          tone="emerald"
          icon={<CheckCircle2 className="w-4 h-4" />}
          onClick={() => onSelectStatus?.('active')}
          sublabel="Canlı yönlendirme açık"
          footer={
            <div className="h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.07] overflow-hidden">
              <div
                className="h-full bg-[#10b981] rounded-full transition-all duration-500"
                style={{ width: `${activationRate}%` }}
              />
            </div>
          }
        />

        <StatCard
          label="Boşta Stok"
          value={effectiveMetrics.unassigned_products}
          tone="amber"
          icon={<Clock className="w-4 h-4" />}
          onClick={() => onSelectStatus?.('unassigned')}
          sublabel={
            <div className="flex items-center justify-between gap-2">
              <span>Aktivasyona hazır</span>
              <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400">
                {effectiveMetrics.disabled_products} pasif
              </span>
            </div>
          }
        />

        <StatCard
          label="Toplam Okutma"
          value={effectiveMetrics.total_scans}
          tone="neutral"
          icon={<BarChart3 className="w-4 h-4 text-emerald-500" />}
          sublabel={
            <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <QrCode className="w-3 h-3" />
                QR {effectiveMetrics.qr_scans.toLocaleString('tr-TR')}
                {sourceBreakdown.hasData && ` (%${sourceBreakdown.qrPct})`}
              </span>
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Wifi className="w-3 h-3" />
                NFC {effectiveMetrics.nfc_scans.toLocaleString('tr-TR')}
                {sourceBreakdown.hasData && ` (%${sourceBreakdown.nfcPct})`}
              </span>
            </div>
          }
          footer={
            <div className="h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.07] overflow-hidden flex">
              {sourceBreakdown.hasData ? (
                <>
                  <div
                    className="h-full bg-[#10b981] transition-all duration-500"
                    style={{ width: `${sourceBreakdown.qrPct}%` }}
                  />
                  <div
                    className="h-full bg-[#f59e0b] transition-all duration-500"
                    style={{ width: `${sourceBreakdown.nfcPct}%` }}
                  />
                </>
              ) : (
                <div className="h-full w-full bg-black/[0.05] dark:bg-white/[0.05]" />
              )}
            </div>
          }
        />
      </section>

      {/* 2. QR vs NFC Activity Chart & Scannable Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Refined Activity Chart (7 / 30 Days) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <h2 className="text-sm font-semibold text-[#111114] dark:text-[#fafafa]">
                  QR &amp; NFC Okutma Aktivitesi
                </h2>
              </div>
              <p className="text-xs text-[#5c5e66] dark:text-zinc-400 mt-1">
                Son {chartDays} günde toplam{' '}
                <span className="font-mono font-semibold tabular-nums text-[#111114] dark:text-zinc-200">
                  {periodSummary.total.toLocaleString('tr-TR')}
                </span>{' '}
                okutma
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {/* Legend */}
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-[#5c5e66] dark:text-zinc-300">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#10b981]" />
                  QR ({periodSummary.qr})
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#5c5e66] dark:text-zinc-300">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#f59e0b]" />
                  NFC ({periodSummary.nfc})
                </span>
              </div>

              {/* Real 7 / 30 Day Switcher */}
              <div className="inline-flex items-center bg-black/[0.04] dark:bg-[#09090b] p-0.5 rounded-lg border border-black/[0.08] dark:border-white/[0.08]">
                {([7, 30] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setChartDays(days)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      chartDays === days
                        ? 'bg-white dark:bg-[#18181b] text-[#111114] dark:text-[#fafafa] font-semibold shadow-2xs'
                        : 'text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-zinc-200'
                    }`}
                  >
                    {days} Gün
                  </button>
                ))}
              </div>
            </div>
          </div>

          {periodSummary.total === 0 ? (
            <EmptyState
              compact
              icon={<BarChart3 className="w-5 h-5" />}
              title={`Son ${chartDays} günde henüz okutma kaydı yok`}
              description="Kartlarınız müşteriler tarafından QR veya NFC ile okutuldukça günlük grafik otomatik olarak dolacaktır."
            />
          ) : (
            <div
              className={`relative pt-2 transition-opacity duration-150 ${
                chartLoading ? 'opacity-60' : 'opacity-100'
              }`}
            >
              {/* Chart Canvas with Y-Axis Ticks & Horizontal Grid */}
              <div className="flex gap-3">
                <div className="flex flex-col justify-between text-[10px] font-mono tabular-nums text-[#5c5e66] dark:text-zinc-500 h-44 pb-6 select-none text-right w-7 shrink-0">
                  <span>{periodSummary.yMax}</span>
                  <span>{Math.round(periodSummary.yMax / 2)}</span>
                  <span>0</span>
                </div>

                <div className="relative flex-1 flex flex-col">
                  {/* Subtle Horizontal Gridlines */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[152px] flex flex-col justify-between"
                  >
                    <div className="border-t border-dashed border-black/[0.07] dark:border-white/[0.07]" />
                    <div className="border-t border-dashed border-black/[0.07] dark:border-white/[0.07]" />
                    <div className="border-t border-black/[0.09] dark:border-white/[0.09]" />
                  </div>

                  {/* Bars Row */}
                  <div
                    className={`relative z-10 grid items-end h-[152px] ${
                      chartDays === 7 ? 'grid-cols-7 gap-3' : 'gap-1'
                    }`}
                    style={
                      chartDays === 30
                        ? {
                            gridTemplateColumns: `repeat(${dailyScans.length}, minmax(0, 1fr))`,
                          }
                        : undefined
                    }
                  >
                    {dailyScans.map((day) => {
                      const heightPct =
                        day.total > 0
                          ? Math.max(
                              6,
                              Math.round((day.total / periodSummary.yMax) * 100)
                            )
                          : 0
                      const qrSharePct =
                        day.total > 0
                          ? Math.round((day.qr / day.total) * 100)
                          : 0
                      const nfcSharePct =
                        day.total > 0
                          ? Math.round((day.nfc / day.total) * 100)
                          : 0
                      const otherSharePct = Math.max(
                        0,
                        100 - qrSharePct - nfcSharePct
                      )
                      const isHovered = hoveredDay === day.date

                      return (
                        <div
                          key={day.date}
                          onMouseEnter={() => setHoveredDay(day.date)}
                          onMouseLeave={() => setHoveredDay(null)}
                          className="relative h-full flex flex-col justify-end items-center group"
                        >
                          {isHovered && (
                            <div className="absolute -top-12 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap bg-[#111114] dark:bg-[#18181b] text-white text-[11px] font-mono tabular-nums px-2.5 py-1.5 rounded-lg shadow-xl border border-white/10 pointer-events-none">
                              <div className="font-semibold">{day.label}</div>
                              <div className="text-[10px] text-zinc-300 mt-0.5">
                                QR {day.qr} · NFC {day.nfc}
                                {day.unknown > 0 ? ` · Diğer ${day.unknown}` : ''}
                              </div>
                            </div>
                          )}

                          <div
                            className={`w-full ${
                              chartDays === 7 ? 'max-w-[36px]' : 'max-w-[14px]'
                            } h-full flex flex-col justify-end rounded-t-md overflow-hidden`}
                          >
                            {day.total > 0 ? (
                              <div
                                className="w-full flex flex-col justify-end rounded-t-md overflow-hidden transition-all duration-300 group-hover:brightness-110"
                                style={{ height: `${heightPct}%` }}
                              >
                                {otherSharePct > 0 && (
                                  <div
                                    className="w-full bg-zinc-400 dark:bg-zinc-500"
                                    style={{ height: `${otherSharePct}%` }}
                                  />
                                )}
                                {nfcSharePct > 0 && (
                                  <div
                                    className="w-full bg-[#f59e0b]"
                                    style={{ height: `${nfcSharePct}%` }}
                                  />
                                )}
                                {qrSharePct > 0 && (
                                  <div
                                    className="w-full bg-[#10b981]"
                                    style={{ height: `${qrSharePct}%` }}
                                  />
                                )}
                              </div>
                            ) : (
                              <div className="w-full h-[2px] bg-black/[0.08] dark:bg-white/[0.08] rounded-full" />
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* X-Axis Labels */}
                  <div
                    className={`grid mt-2 text-[10px] text-[#5c5e66] dark:text-zinc-500 font-medium ${
                      chartDays === 7 ? 'grid-cols-7 gap-3' : 'gap-1'
                    }`}
                    style={
                      chartDays === 30
                        ? {
                            gridTemplateColumns: `repeat(${dailyScans.length}, minmax(0, 1fr))`,
                          }
                        : undefined
                    }
                  >
                    {dailyScans.map((day, idx) => {
                      const showLabel =
                        chartDays === 7 ||
                        idx === 0 ||
                        idx === dailyScans.length - 1 ||
                        idx % 5 === 0
                      return (
                        <span
                          key={day.date}
                          className="text-center truncate leading-none"
                        >
                          {showLabel ? day.label : ''}
                        </span>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Scannable Recent Activity Feed */}
        <div className="lg:col-span-5 min-w-0 overflow-hidden bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <Activity className="w-4 h-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-[#111114] dark:text-[#fafafa]">
                Son Okutmalar
              </h2>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[#5c5e66] dark:text-zinc-400">
              Son {recentScans.length} kayıt
            </span>
          </div>

          {recentScans.length === 0 ? (
            <EmptyState
              compact
              icon={<Activity className="w-5 h-5" />}
              title="Henüz okutma kaydı bulunmuyor"
              description="İlk QR taraması veya NFC dokunuşu burada anlık olarak listelenir."
            />
          ) : (
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06] max-h-[260px] overflow-y-auto overflow-x-hidden pr-1 thin-scrollbar">
              {recentScans.map((ev) => {
                const evProd = ev.products
                const evBiz = evProd?.businesses
                  ? Array.isArray(evProd.businesses)
                    ? evProd.businesses[0]
                    : evProd.businesses
                  : null
                const hasKnownSource = ev.source === 'qr' || ev.source === 'nfc'

                return (
                  <div
                    key={ev.id}
                    className="py-2.5 px-2 rounded-lg hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-3 min-w-0"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-xs text-[#111114] dark:text-[#fafafa] shrink-0">
                          {evProd?.display_code || 'QR-????'}
                        </span>
                        {evProd?.card_type && (
                          <CardTypeBadge cardType={evProd.card_type} short />
                        )}
                      </div>
                      <p className="text-xs text-[#5c5e66] dark:text-zinc-400 truncate">
                        {evBiz?.business_name || 'İşletme tanımlı değil'}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {hasKnownSource && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                            ev.source === 'nfc'
                              ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                          }`}
                        >
                          {ev.source === 'nfc' ? (
                            <Wifi className="w-2.5 h-2.5" />
                          ) : (
                            <QrCode className="w-2.5 h-2.5" />
                          )}
                          {ev.source.toUpperCase()}
                        </span>
                      )}
                      <span className="text-[11px] font-mono tabular-nums text-[#5c5e66] dark:text-zinc-500">
                        {new Date(ev.created_at).toLocaleString('tr-TR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. Card Type Distribution & Most Active Businesses (Real Data Only) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card Type Distribution */}
        <div className="lg:col-span-7 bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-[#111114] dark:text-[#fafafa]">
                Kart Türü Dağılımı
              </h2>
            </div>
            <span className="text-xs text-[#5c5e66] dark:text-zinc-500">
              Filtrelemek için seçin
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {ALL_CARD_TYPES.map((ct) => {
              const meta = CARD_TYPE_META[ct]
              const count = effectiveMetrics.card_type_breakdown[ct] ?? 0
              const pct =
                effectiveMetrics.total_products > 0
                  ? Math.round((count / effectiveMetrics.total_products) * 100)
                  : 0
              const isSelected = activeCardTypeFilter === ct

              return (
                <button
                  key={ct}
                  type="button"
                  onClick={() => onSelectCardType?.(isSelected ? 'all' : ct)}
                  className={`text-left rounded-xl p-3 border transition-colors cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-black/[0.02] dark:bg-[#18181b]/70 border-black/[0.07] dark:border-white/[0.07] hover:border-black/[0.16] dark:hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border ${meta.badgeClass}`}
                    >
                      <CardTypeIcon cardType={ct} className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-mono text-base font-semibold tabular-nums text-[#111114] dark:text-[#fafafa]">
                      {count.toLocaleString('tr-TR')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 text-xs">
                    <span className="font-medium text-[#111114] dark:text-zinc-200 truncate">
                      {meta.shortLabel}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#5c5e66] dark:text-zinc-500">
                      %{pct}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Most Active Businesses (Real Derived Stats) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-[#111114] dark:text-[#fafafa]">
                En Aktif İşletmeler
              </h2>
            </div>
            {onOpenBusinesses && (
              <button
                type="button"
                onClick={onOpenBusinesses}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <span>Tümü</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>

          {topBizStats.length === 0 ? (
            <EmptyState
              compact
              icon={<Building2 className="w-5 h-5" />}
              title="Aktif işletme verisi bekleniyor"
              description="İşletmelere kart atandıkça en yüksek etkileşim alan işletmeler burada listelenir."
            />
          ) : (
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
              {topBizStats.map((item) => (
                <div
                  key={item.business_id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <InitialAvatar name={item.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111114] dark:text-zinc-100 truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[#5c5e66] dark:text-zinc-500 truncate">
                        {item.city} · {item.active_card_count}/{item.card_count}{' '}
                        aktif kart
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono font-semibold tabular-nums text-[#111114] dark:text-[#fafafa]">
                      {item.total_scans.toLocaleString('tr-TR')} okutma
                    </p>
                    <p className="text-[10px] font-mono tabular-nums text-[#5c5e66] dark:text-zinc-500">
                      QR {item.qr_scans} · NFC {item.nfc_scans}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
})

export default StatsOverview
