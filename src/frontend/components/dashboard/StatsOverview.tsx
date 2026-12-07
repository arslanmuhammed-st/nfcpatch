'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { ALL_CARD_TYPES, CARD_TYPE_META } from '@shared/constants'
import {
  CardType,
  DashboardMetrics,
  DailyScanPoint,
  ProductStatus,
  ScanEvent,
  TopBusinessStat,
  createEmptyDashboardMetrics,
} from '@shared/types'
import { apiClient } from '@frontend/services/api-client'
import { CardTypeBadge, CardTypeIcon } from '@frontend/components/ui/badges'
import {
  StatCard,
  EmptyState,
  Skeleton,
  InitialAvatar,
} from '@frontend/components/ui/primitives'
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
  refreshKey: number
  optimisticDelta?: Partial<DashboardMetrics>
  activeCardTypeFilter?: 'all' | CardType
  onMetricsLoaded?: (metrics: DashboardMetrics) => void
  onSelectStatus?: (status: 'all' | ProductStatus) => void
  onSelectCardType?: (cardType: 'all' | CardType) => void
  onOpenBusinesses?: () => void
}

const EMPTY_METRICS = createEmptyDashboardMetrics()

const StatsOverview = React.memo(function StatsOverview({
  refreshKey,
  optimisticDelta,
  activeCardTypeFilter = 'all',
  onMetricsLoaded,
  onSelectStatus,
  onSelectCardType,
  onOpenBusinesses,
}: StatsOverviewProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics>(EMPTY_METRICS)
  const [chartDays, setChartDays] = useState<7 | 30>(7)
  const [dailyScans, setDailyScans] = useState<DailyScanPoint[]>([])
  const [recentScans, setRecentScans] = useState<ScanEvent[]>([])
  const [topBizStats, setTopBizStats] = useState<TopBusinessStat[]>([])
  const [loading, setLoading] = useState(true)
  const [chartLoading, setChartLoading] = useState(false)
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)

  const loadOverview = useCallback(
    async (days: 7 | 30, isChartSwitch = false) => {
      if (isChartSwitch) setChartLoading(true)
      try {
        const data = await apiClient.analytics.getOverview(days)
        setMetrics(data.metrics)
        setDailyScans(data.dailyScans)
        setRecentScans(data.recentScans)
        setTopBizStats(data.topBusinesses)
        onMetricsLoaded?.(data.metrics)
      } catch {
        // Keep previous data on transient error
      } finally {
        setLoading(false)
        setChartLoading(false)
      }
    },
    [onMetricsLoaded]
  )

  useEffect(() => {
    loadOverview(chartDays, !loading)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, chartDays, loadOverview])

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
              <div className="flex gap-3">
                <div className="flex flex-col justify-between text-[10px] font-mono tabular-nums text-[#5c5e66] dark:text-zinc-500 h-44 pb-6 select-none text-right w-7 shrink-0">
                  <span>{periodSummary.yMax}</span>
                  <span>{Math.round(periodSummary.yMax / 2)}</span>
                  <span>0</span>
                </div>

                <div className="relative flex-1 flex flex-col">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[152px] flex flex-col justify-between"
                  >
                    <div className="border-t border-dashed border-black/[0.07] dark:border-white/[0.07]" />
                    <div className="border-t border-dashed border-black/[0.07] dark:border-white/[0.07]" />
                    <div className="border-t border-black/[0.09] dark:border-white/[0.09]" />
                  </div>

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

      {/* 3. Card Type Distribution & Most Active Businesses */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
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
