'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  ALL_CARD_TYPES,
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
  Package,
  CheckCircle2,
  Clock,
  BarChart3,
  QrCode,
  Wifi,
  Activity,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  ShieldBan,
  Layers,
} from 'lucide-react'

interface StatsOverviewProps {
  supabase: SupabaseClient
  refreshKey: number
  optimisticDelta?: Partial<DashboardMetrics>
  activeCardTypeFilter?: 'all' | CardType
  onMetricsLoaded?: (metrics: DashboardMetrics) => void
  onSelectStatus?: (status: 'all' | ProductStatus) => void
  onSelectCardType?: (cardType: 'all' | CardType) => void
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

function buildLastSevenDaysSkeleton(): DailyScanPoint[] {
  const days: DailyScanPoint[] = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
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
  const jsonObj = row.card_type_breakdown as Record<string, unknown> | null | undefined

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
  onMetricsLoaded,
  onSelectStatus,
  onSelectCardType,
}: StatsOverviewProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics>(EMPTY_METRICS)
  const [dailyScans, setDailyScans] = useState<DailyScanPoint[]>(() =>
    buildLastSevenDaysSkeleton()
  )
  const [recentScans, setRecentScans] = useState<ScanEvent[]>([])
  const [showLiveFeed, setShowLiveFeed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)

  const loadMetrics = useCallback(async () => {
    try {
      // 1. Primary path: single lightweight PostgreSQL RPC get_dashboard_metrics()
      const rpcRes = await supabase.rpc('get_dashboard_metrics')
      let resolvedMetrics: DashboardMetrics | null = null

      if (!rpcRes.error && rpcRes.data) {
        const row = (Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data) as
          | Record<string, unknown>
          | undefined
        if (row && typeof row.total_products !== 'undefined') {
          const hasV2Breakdown =
            typeof row.card_type_breakdown !== 'undefined' ||
            typeof row.google_review_count !== 'undefined'

          let breakdown = createEmptyCardTypeBreakdown()
          if (hasV2Breakdown) {
            breakdown = parseCardTypeBreakdown(row)
          } else {
            // Legacy v1 RPC fallback: fetch card_type counts via head-only queries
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

      // 2. Fallback: head-only count queries (zero rows transferred)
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

  const loadDailyAndRecent = useCallback(async () => {
    try {
      const dailyRpc = await supabase.rpc('get_daily_scan_breakdown', {
        days_back: 7,
      })

      if (!dailyRpc.error && Array.isArray(dailyRpc.data) && dailyRpc.data.length > 0) {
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
        const skeleton = buildLastSevenDaysSkeleton()
        const sinceIso = `${skeleton[0].date}T00:00:00.000Z`
        const { data: recentWindow } = await supabase
          .from('scan_events')
          .select('source, created_at')
          .gte('created_at', sinceIso)
          .order('created_at', { ascending: false })
          .limit(2000)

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
          setDailyScans(Array.from(map.values()))
        }
      }

      // Recent 10 live scans (graceful query including card_type)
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
    } catch {
      // preserve prior chart data
    }
  }, [supabase])

  useEffect(() => {
    let active = true
    ;(async () => {
      await Promise.all([loadMetrics(), loadDailyAndRecent()])
      if (active) setLoading(false)
    })()
    return () => {
      active = false
    }
  }, [refreshKey, loadMetrics, loadDailyAndRecent])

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
      total_scans: Math.max(0, metrics.total_scans + (optimisticDelta.total_scans ?? 0)),
      qr_scans: Math.max(0, metrics.qr_scans + (optimisticDelta.qr_scans ?? 0)),
      nfc_scans: Math.max(0, metrics.nfc_scans + (optimisticDelta.nfc_scans ?? 0)),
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
    if (total === 0) return { qrPct: 50, nfcPct: 50, hasData: false }
    const qrPct = Math.round((effectiveMetrics.qr_scans / total) * 100)
    return { qrPct, nfcPct: 100 - qrPct, hasData: true }
  }, [effectiveMetrics.qr_scans, effectiveMetrics.nfc_scans])

  const sevenDaySummary = useMemo(() => {
    let qr = 0
    let nfc = 0
    let total = 0
    let maxTotal = 1
    for (const d of dailyScans) {
      qr += d.qr
      nfc += d.nfc
      total += d.total
      if (d.total > maxTotal) maxTotal = d.total
    }
    return { qr, nfc, total, maxTotal }
  }, [dailyScans])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 h-[116px] animate-pulse flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-24 rounded bg-black/[0.08] dark:bg-zinc-800" />
                <div className="w-10 h-10 rounded-xl bg-black/[0.06] dark:bg-zinc-800" />
              </div>
              <div className="h-7 w-16 rounded bg-black/[0.08] dark:bg-zinc-800" />
            </div>
          ))}
        </div>
        <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 h-16 animate-pulse" />
        <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 h-44 animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 4-Column Responsive KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onSelectStatus?.('all')}
          className="text-left bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 shadow-xs dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-black/[0.15] dark:hover:border-zinc-700 cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2 w-full">
            <div className="space-y-1">
              <p className="text-xs text-[#6e6e73] dark:text-zinc-400 font-medium">
                Toplam Stok
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] font-mono tabular-nums">
                {effectiveMetrics.total_products.toLocaleString('tr-TR')}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#f5f5f7] dark:bg-zinc-800/80 border border-black/[0.08] dark:border-zinc-700/60 flex items-center justify-center text-[#1d1d1f] dark:text-zinc-300 shrink-0">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#6e6e73] dark:text-zinc-500">
            <span>Aktiflik Oranı</span>
            <span className="font-mono font-semibold text-[#10b981]">
              %{activationRate}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectStatus?.('active')}
          className="text-left bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 shadow-xs dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-emerald-300/70 dark:hover:border-emerald-500/35 cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2 w-full">
            <div className="space-y-1">
              <p className="text-xs text-[#6e6e73] dark:text-zinc-400 font-medium">
                Aktif Kartlar
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#10b981] font-mono tabular-nums">
                {effectiveMetrics.active_products.toLocaleString('tr-TR')}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 flex items-center justify-center text-[#10b981] shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-[#10b981] transition-all duration-500 rounded-full"
              style={{ width: `${activationRate}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectStatus?.('unassigned')}
          className="text-left bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 shadow-xs dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-amber-300/70 dark:hover:border-amber-500/35 cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2 w-full">
            <div className="space-y-1">
              <p className="text-xs text-[#6e6e73] dark:text-zinc-400 font-medium">
                Boşta Stok
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f59e0b] font-mono tabular-nums">
                {effectiveMetrics.unassigned_products.toLocaleString('tr-TR')}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-[#f59e0b]/10 border border-amber-200 dark:border-[#f59e0b]/25 flex items-center justify-center text-[#f59e0b] shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#6e6e73] dark:text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <ShieldBan className="w-3 h-3 text-rose-500" />
              Pasif Kart
            </span>
            <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
              {effectiveMetrics.disabled_products.toLocaleString('tr-TR')}
            </span>
          </div>
        </button>

        <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 shadow-xs dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:hover:border-zinc-700">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <p className="text-xs text-[#6e6e73] dark:text-zinc-400 font-medium">
                Toplam Okutma
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] font-mono tabular-nums">
                {effectiveMetrics.total_scans.toLocaleString('tr-TR')}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 flex items-center justify-center text-[#10b981] shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#6e6e73] dark:text-zinc-400">
              <span className="inline-flex items-center gap-1 text-[#10b981]">
                <QrCode className="w-3 h-3" />
                QR: {effectiveMetrics.qr_scans.toLocaleString('tr-TR')}
                {sourceBreakdown.hasData && (
                  <span className="opacity-75">({sourceBreakdown.qrPct}%)</span>
                )}
              </span>
              <span className="inline-flex items-center gap-1 text-[#f59e0b]">
                <Wifi className="w-3 h-3" />
                NFC: {effectiveMetrics.nfc_scans.toLocaleString('tr-TR')}
                {sourceBreakdown.hasData && (
                  <span className="opacity-75">({sourceBreakdown.nfcPct}%)</span>
                )}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-zinc-800 overflow-hidden flex">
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
                <div className="h-full w-full bg-black/[0.06] dark:bg-zinc-800" />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Card Type Distribution Pills */}
      <section className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl px-4 py-3.5 shadow-xs dark:shadow-none flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
          <Layers className="w-4 h-4 text-[#10b981]" />
          <span>Kart Türü Dağılımı</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectCardType?.('all')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              activeCardTypeFilter === 'all'
                ? 'bg-[#1d1d1f] dark:bg-[#fafafa] text-white dark:text-[#09090b] border-transparent shadow-xs'
                : 'bg-[#f5f5f7] dark:bg-[#09090b] text-[#6e6e73] dark:text-zinc-400 border-black/[0.08] dark:border-zinc-800 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
            }`}
          >
            <span>Tümü</span>
            <span className="font-mono text-[11px] opacity-80">
              {effectiveMetrics.total_products.toLocaleString('tr-TR')}
            </span>
          </button>

          {ALL_CARD_TYPES.map((ct) => {
            const meta = CARD_TYPE_META[ct]
            const count = effectiveMetrics.card_type_breakdown[ct] ?? 0
            const isSelected = activeCardTypeFilter === ct
            return (
              <button
                key={ct}
                type="button"
                onClick={() => onSelectCardType?.(isSelected ? 'all' : ct)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                  isSelected
                    ? `${meta.pillActiveClass} shadow-xs`
                    : `${meta.badgeClass} hover:opacity-90`
                }`}
              >
                <CardTypeIcon cardType={ct} className="w-3.5 h-3.5 shrink-0" />
                <span>{meta.shortLabel}</span>
                <span className="font-mono text-[11px] px-1.5 py-0.2 rounded-full bg-black/[0.06] dark:bg-white/[0.1]">
                  {count.toLocaleString('tr-TR')}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Lightweight 7-Day QR vs NFC Activity Bar Breakdown + Collapsible Live Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xs dark:shadow-none flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-[#10b981] flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                  Son 7 Gün QR / NFC Aktivitesi
                </h2>
                <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400">
                  Toplam{' '}
                  <span className="font-mono font-semibold text-[#1d1d1f] dark:text-zinc-200">
                    {sevenDaySummary.total.toLocaleString('tr-TR')}
                  </span>{' '}
                  okutma
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 text-[#6e6e73] dark:text-zinc-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#10b981]" />
                QR ({sevenDaySummary.qr})
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#6e6e73] dark:text-zinc-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#f59e0b]" />
                NFC ({sevenDaySummary.nfc})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-3">
            {dailyScans.map((day) => {
              const totalHeightPct =
                day.total > 0
                  ? Math.max(12, Math.round((day.total / sevenDaySummary.maxTotal) * 100))
                  : 6
              const qrSharePct = day.total > 0 ? Math.round((day.qr / day.total) * 100) : 0
              const nfcSharePct =
                day.total > 0 ? Math.round((day.nfc / day.total) * 100) : 0
              const otherSharePct = Math.max(0, 100 - qrSharePct - nfcSharePct)
              const isHovered = hoveredDay === day.date

              return (
                <div
                  key={day.date}
                  onMouseEnter={() => setHoveredDay(day.date)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="relative flex flex-col items-center gap-1.5 h-full justify-end group"
                >
                  {isHovered && (
                    <div className="absolute -top-9 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-[#1d1d1f] dark:bg-zinc-950 text-white text-[10px] font-mono px-2 py-1 rounded-lg shadow-lg border border-white/10 pointer-events-none">
                      {day.label}: QR {day.qr} · NFC {day.nfc}
                      {day.unknown > 0 ? ` · Diğer ${day.unknown}` : ''}
                    </div>
                  )}

                  <span className="text-[10px] font-mono tabular-nums text-[#6e6e73] dark:text-zinc-400">
                    {day.total > 0 ? day.total : '·'}
                  </span>

                  <div className="w-full max-w-[34px] h-16 bg-[#f5f5f7] dark:bg-zinc-900 rounded-lg overflow-hidden flex flex-col justify-end border border-black/[0.05] dark:border-zinc-800/80">
                    {day.total > 0 ? (
                      <div
                        className="w-full flex flex-col justify-end transition-all duration-300"
                        style={{ height: `${totalHeightPct}%` }}
                      >
                        {otherSharePct > 0 && (
                          <div
                            className="w-full bg-zinc-400/70 dark:bg-zinc-500"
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
                      <div className="w-full h-1 bg-black/[0.06] dark:bg-zinc-800" />
                    )}
                  </div>

                  <span className="text-[10px] text-[#6e6e73] dark:text-zinc-500 font-medium truncate max-w-full">
                    {day.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Collapsible Live Scan Feed ("Son 10 Canlı Okutma") */}
        <div className="lg:col-span-5 bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs dark:shadow-none flex flex-col">
          <button
            type="button"
            onClick={() => setShowLiveFeed((v) => !v)}
            className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#f5f5f7]/60 dark:hover:bg-zinc-900/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
              <Activity className="w-4 h-4 text-[#10b981]" />
              <span className="text-xs sm:text-sm font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                Son 10 Canlı Okutma
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#f5f5f7] dark:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                {recentScans.length}
              </span>
            </div>
            {showLiveFeed ? (
              <ChevronUp className="w-4 h-4 text-[#6e6e73] dark:text-zinc-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#6e6e73] dark:text-zinc-400" />
            )}
          </button>

          {!showLiveFeed && recentScans.length > 0 && (
            <div className="px-4 sm:px-5 pb-4 pt-1 space-y-2">
              {recentScans.slice(0, 3).map((ev) => {
                const evProd = ev.products
                const evBiz = evProd?.businesses
                  ? Array.isArray(evProd.businesses)
                    ? evProd.businesses[0]
                    : evProd.businesses
                  : null
                return (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 text-xs bg-[#f5f5f7]/70 dark:bg-[#09090b]/70 border border-black/[0.05] dark:border-zinc-800/80 rounded-xl px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-semibold text-[#1d1d1f] dark:text-[#fafafa] shrink-0">
                        {evProd?.display_code || 'QR-????'}
                      </span>
                      {evProd?.card_type && (
                        <CardTypeBadge cardType={evProd.card_type} short />
                      )}
                      <span className="text-[#6e6e73] dark:text-zinc-400 truncate">
                        {evBiz?.business_name || 'Tanımsız İşletme'}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border ${
                        ev.source === 'nfc'
                          ? 'bg-amber-50 dark:bg-[#f59e0b]/10 text-amber-700 dark:text-[#f59e0b] border-amber-200 dark:border-[#f59e0b]/25'
                          : ev.source === 'qr'
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                            : 'bg-white dark:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400 border-black/[0.08] dark:border-zinc-700'
                      }`}
                    >
                      {ev.source.toUpperCase()}
                    </span>
                  </div>
                )
              })}
              {recentScans.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowLiveFeed(true)}
                  className="w-full text-[11px] font-medium text-[#10b981] hover:underline text-center pt-0.5 cursor-pointer"
                >
                  Tümünü göster ({recentScans.length})
                </button>
              )}
            </div>
          )}

          {!showLiveFeed && recentScans.length === 0 && (
            <div className="px-4 pb-5 pt-2 text-center text-xs text-[#6e6e73] dark:text-zinc-500">
              Henüz okutma kaydı bulunmuyor.
            </div>
          )}

          {showLiveFeed && (
            <div className="border-t border-black/[0.08] dark:border-zinc-800 px-4 sm:px-5 py-2.5 max-h-60 overflow-y-auto">
              {recentScans.length === 0 ? (
                <p className="text-xs text-[#6e6e73] dark:text-zinc-500 py-4 text-center">
                  Henüz okutma kaydı bulunmuyor.
                </p>
              ) : (
                <div className="divide-y divide-black/[0.06] dark:divide-zinc-800">
                  {recentScans.map((ev) => {
                    const evProd = ev.products
                    const evBiz = evProd?.businesses
                      ? Array.isArray(evProd.businesses)
                        ? evProd.businesses[0]
                        : evProd.businesses
                      : null
                    return (
                      <div
                        key={ev.id}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-semibold text-[#1d1d1f] dark:text-[#fafafa] shrink-0">
                            {evProd?.display_code || 'QR-????'}
                          </span>
                          {evProd?.card_type && (
                            <CardTypeBadge cardType={evProd.card_type} short />
                          )}
                          <span className="text-[#6e6e73] dark:text-zinc-400 truncate">
                            {evBiz?.business_name || 'Tanımsız İşletme'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border ${
                              ev.source === 'nfc'
                                ? 'bg-amber-50 dark:bg-[#f59e0b]/10 text-amber-700 dark:text-[#f59e0b] border-amber-200 dark:border-[#f59e0b]/25'
                                : ev.source === 'qr'
                                  ? 'bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                                  : 'bg-[#f5f5f7] dark:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400 border-black/[0.08] dark:border-zinc-700'
                            }`}
                          >
                            {ev.source === 'nfc' ? (
                              <Wifi className="w-2.5 h-2.5" />
                            ) : (
                              <QrCode className="w-2.5 h-2.5" />
                            )}
                            {ev.source.toUpperCase()}
                          </span>
                          <span className="text-[10px] text-[#6e6e73] dark:text-zinc-500 font-mono">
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
          )}
        </div>
      </section>
    </div>
  )
})

export default StatsOverview
