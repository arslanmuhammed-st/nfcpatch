'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/client'
import {
  Business,
  CardType,
  DashboardMetrics,
  Product,
  ProductStatus,
  createEmptyCardTypeBreakdown,
} from '@/types/database'
import ThemeToggle from '@/components/ThemeToggle'
import PrintExportModal from '@/components/dashboard/PrintExportModal'
import StatsOverview from '@/components/dashboard/StatsOverview'
import InventoryManager from '@/components/dashboard/InventoryManager'
import BusinessesTab from '@/components/dashboard/BusinessesTab'
import ActivateDrawer from '@/components/dashboard/ActivateDrawer'
import BatchGenerateModal from '@/components/dashboard/BatchGenerateModal'
import LiveQrTestModal from '@/components/dashboard/LiveQrTestModal'
import ToastContainer, {
  ToastItem,
  ToastType,
} from '@/components/dashboard/ToastContainer'
import {
  LayoutDashboard,
  QrCode,
  Building2,
  Printer,
  Zap,
  PlusCircle,
  RefreshCw,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
} from 'lucide-react'

type DashboardView = 'overview' | 'products' | 'businesses'

const INITIAL_METRICS: DashboardMetrics = {
  total_products: 0,
  active_products: 0,
  unassigned_products: 0,
  disabled_products: 0,
  total_scans: 0,
  qr_scans: 0,
  nfc_scans: 0,
  card_type_breakdown: createEmptyCardTypeBreakdown(),
}

const VIEW_META: Record<
  DashboardView,
  { title: string; subtitle: string }
> = {
  overview: {
    title: 'Genel Bakış',
    subtitle: 'Canlı stok durumu, QR / NFC etkileşim grafiği ve son okutmalar',
  },
  products: {
    title: 'Kart Envanteri',
    subtitle: 'Tüm NFC & QR kartları filtreleyin, detay çekmecesinden yönetin',
  },
  businesses: {
    title: 'İşletmeler',
    subtitle: 'Müşteri işletmeleri, tanımlı kartlar ve canlı müşteri paneli bağlantıları',
  },
}

export default function DashboardPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://nfcpatch.link'
  ).replace(/\/$/, '')

  // Navigation & shell state
  const [activeView, setActiveView] = useState<DashboardView>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // Filter & refresh state
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all')
  const [cardTypeFilter, setCardTypeFilter] = useState<'all' | CardType>('all')
  const [refreshKey, setRefreshKey] = useState<number>(0)
  const [refreshing, setRefreshing] = useState<boolean>(false)

  // Shared real data state
  const [metrics, setMetrics] = useState<DashboardMetrics>(INITIAL_METRICS)
  const [optimisticDelta, setOptimisticDelta] = useState<
    Partial<DashboardMetrics> | undefined
  >(undefined)
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [loadingBusinesses, setLoadingBusinesses] = useState<boolean>(true)

  // Drawers & Modals
  const [isActivateOpen, setIsActivateOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState<'activate' | 'edit'>('activate')
  const [activatePreselectedProduct, setActivatePreselectedProduct] =
    useState<Product | null>(null)
  const [activatePreselectedBizId, setActivatePreselectedBizId] = useState<
    string | null
  >(null)

  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false)
  const [testingProduct, setTestingProduct] = useState<Product | null>(null)

  // Print Export Modal state
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false)
  const [printProducts, setPrintProducts] = useState<Product[]>([])
  const [printSelectedIds, setPrintSelectedIds] = useState<string[]>([])
  const [loadingPrintProducts, setLoadingPrintProducts] = useState(false)

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-3), { id, message, type }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 3200)
    },
    []
  )

  // Close mobile sidebar drawer on Escape
  useEffect(() => {
    if (!mobileNavOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileNavOpen])

  const fetchBusinesses = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('businesses')
        .select(
          'id, business_name, google_review_url, city, notes, access_token, created_at'
        )
        .order('business_name', { ascending: true })

      if (!error && data) {
        setBusinesses(data as Business[])
      } else {
        const { data: legacy } = await supabase
          .from('businesses')
          .select('id, business_name, google_review_url, city, notes, created_at')
          .order('business_name', { ascending: true })
        if (legacy) {
          setBusinesses(legacy as Business[])
        }
      }
    } finally {
      setLoadingBusinesses(false)
    }
  }, [supabase])

  // Keep lightweight metrics synced even when user is on Inventory or Businesses view
  const fetchLightweightMetrics = useCallback(async () => {
    try {
      const rpcRes = await supabase.rpc('get_dashboard_metrics')
      if (!rpcRes.error && rpcRes.data) {
        const row = (
          Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data
        ) as Record<string, unknown> | undefined
        if (row && typeof row.total_products !== 'undefined') {
          const breakdown = createEmptyCardTypeBreakdown()
          const rawMap = row.card_type_breakdown as
            | Record<string, unknown>
            | null
            | undefined
          if (rawMap && typeof rawMap === 'object') {
            breakdown.google_review = Number(rawMap.google_review) || 0
            breakdown.instagram = Number(rawMap.instagram) || 0
            breakdown.whatsapp = Number(rawMap.whatsapp) || 0
            breakdown.iban = Number(rawMap.iban) || 0
            breakdown.sahibinden = Number(rawMap.sahibinden) || 0
            breakdown.multi_link = Number(rawMap.multi_link) || 0
          }
          setMetrics({
            total_products: Number(row.total_products) || 0,
            active_products: Number(row.active_products) || 0,
            unassigned_products: Number(row.unassigned_products) || 0,
            disabled_products: Number(row.disabled_products) || 0,
            total_scans: Number(row.total_scans) || 0,
            qr_scans: Number(row.qr_scans) || 0,
            nfc_scans: Number(row.nfc_scans) || 0,
            card_type_breakdown: breakdown,
          })
          setOptimisticDelta(undefined)
        }
      }
    } catch {
      // handled gracefully by StatsOverview when active
    }
  }, [supabase])

  useEffect(() => {
    fetchBusinesses()
    if (activeView !== 'overview') {
      fetchLightweightMetrics()
    }
  }, [fetchBusinesses, fetchLightweightMetrics, refreshKey, activeView])

  const triggerGlobalRefresh = useCallback(async (withSpinner = false) => {
    if (withSpinner) setRefreshing(true)
    setOptimisticDelta(undefined)
    setRefreshKey((k) => k + 1)
    if (withSpinner) {
      setTimeout(() => setRefreshing(false), 600)
    }
  }, [])

  const handleMetricsLoaded = useCallback((next: DashboardMetrics) => {
    setMetrics(next)
    setOptimisticDelta(undefined)
  }, [])

  const handleOptimisticDelta = useCallback(
    (delta: Partial<DashboardMetrics>) => {
      setOptimisticDelta((prev) => ({
        total_products: (prev?.total_products ?? 0) + (delta.total_products ?? 0),
        active_products:
          (prev?.active_products ?? 0) + (delta.active_products ?? 0),
        unassigned_products:
          (prev?.unassigned_products ?? 0) + (delta.unassigned_products ?? 0),
        disabled_products:
          (prev?.disabled_products ?? 0) + (delta.disabled_products ?? 0),
      }))
    },
    []
  )

  const handleBusinessCreated = useCallback((biz: Business) => {
    setBusinesses((prev) => {
      if (prev.some((b) => b.id === biz.id)) return prev
      return [biz, ...prev].sort((a, b) =>
        a.business_name.localeCompare(b.business_name, 'tr')
      )
    })
  }, [])

  const handleBusinessUpdated = useCallback((updated: Business) => {
    setBusinesses((prev) =>
      prev.map((b) => (b.id === updated.id ? updated : b))
    )
    setRefreshKey((k) => k + 1)
  }, [])

  const openPrintModal = useCallback(
    async (selectedIds: string[] = []) => {
      setMobileNavOpen(false)
      setPrintSelectedIds(selectedIds)
      setIsPrintModalOpen(true)
      setLoadingPrintProducts(true)

      try {
        if (selectedIds.length > 0) {
          const collected: Product[] = []
          for (let i = 0; i < selectedIds.length; i += 200) {
            const slice = selectedIds.slice(i, i + 200)
            const { data } = await supabase
              .from('products')
              .select(
                'id, product_code, display_code, card_type, nfc_type, status, business_id, activated_at, created_at'
              )
              .in('id', slice)
              .order('product_code', { ascending: true })
            if (data) collected.push(...(data as unknown as Product[]))
          }
          setPrintProducts(collected)
        } else {
          const all: Product[] = []
          const step = 1000
          for (let offset = 0; offset < 10000; offset += step) {
            const { data } = await supabase
              .from('products')
              .select(
                'id, product_code, display_code, card_type, nfc_type, status, business_id, activated_at, created_at'
              )
              .order('product_code', { ascending: true })
              .range(offset, offset + step - 1)

            if (!data || data.length === 0) break
            all.push(...(data as unknown as Product[]))
            if (data.length < step) break
          }
          setPrintProducts(all)
        }
      } catch {
        showToast('Baskı listesi yüklenirken hata oluştu.', 'error')
      } finally {
        setLoadingPrintProducts(false)
      }
    },
    [supabase, showToast]
  )

  const handleOpenActivate = useCallback((product?: Product) => {
    setMobileNavOpen(false)
    setDrawerMode('activate')
    setActivatePreselectedProduct(product ?? null)
    setActivatePreselectedBizId(null)
    setIsActivateOpen(true)
  }, [])

  const handleOpenEdit = useCallback((product: Product) => {
    setDrawerMode('edit')
    setActivatePreselectedProduct(product)
    setActivatePreselectedBizId(null)
    setIsActivateOpen(true)
  }, [])

  const handleQuickAddCardForBusiness = useCallback((businessId: string) => {
    setDrawerMode('activate')
    setActivatePreselectedProduct(null)
    setActivatePreselectedBizId(businessId)
    setIsActivateOpen(true)
  }, [])

  const handleSelectStatusFromOverview = useCallback(
    (status: 'all' | ProductStatus) => {
      setStatusFilter(status)
      setActiveView('products')
    },
    []
  )

  const handleSelectCardTypeFromOverview = useCallback(
    (ct: 'all' | CardType) => {
      setCardTypeFilter(ct)
      setActiveView('products')
    },
    []
  )

  const handleSelectView = useCallback((view: DashboardView) => {
    setActiveView(view)
    setMobileNavOpen(false)
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const effectiveMetrics = useMemo<DashboardMetrics>(() => {
    if (!optimisticDelta) return metrics
    return {
      ...metrics,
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
    }
  }, [metrics, optimisticDelta])

  const navItems: {
    id: DashboardView
    label: string
    icon: typeof LayoutDashboard
    count?: number
  }[] = [
    { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard },
    {
      id: 'products',
      label: 'Kart Envanteri',
      icon: QrCode,
      count: effectiveMetrics.total_products,
    },
    {
      id: 'businesses',
      label: 'İşletmeler',
      icon: Building2,
      count: businesses.length,
    },
  ]

  const meta = VIEW_META[activeView]

  return (
    <div className="min-h-screen bg-[#f7f7f9] dark:bg-[#09090b] text-[#111114] dark:text-[#fafafa] flex transition-colors duration-200">
      {/* Desktop Fixed / Collapsible Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white dark:bg-[#0d0d10] border-r border-black/[0.08] dark:border-white/[0.08] transition-[width] duration-200 z-30 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {/* Brand Header (matches Top Command Bar exact h-16 hairline border) */}
        <div className="h-16 shrink-0 box-border px-3.5 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-2">
          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => handleSelectView('overview')}
              className="flex items-center gap-2 min-w-0 cursor-pointer"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-light.png"
                alt="NFCPATCH"
                className="h-7 w-auto object-contain block dark:hidden"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="NFCPATCH"
                className="h-7 w-auto object-contain hidden dark:block"
              />
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400">
                v2
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelectView('overview')}
              title="NFCPATCH"
              className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 flex items-center justify-center font-mono font-bold text-xs mx-auto cursor-pointer"
            >
              NP
            </button>
          )}

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              title="Menüyü Daralt"
              aria-label="Menüyü Daralt"
              className="p-1.5 rounded-lg text-[#5c5e66] dark:text-zinc-500 hover:text-[#111114] dark:hover:text-zinc-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto overflow-x-hidden thin-scrollbar">
          {!sidebarCollapsed && (
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#5c5e66] dark:text-zinc-500">
              Çalışma Alanı
            </p>
          )}

          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeView === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectView(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 font-semibold border border-emerald-500/20'
                    : 'text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-zinc-100 hover:bg-black/[0.04] dark:hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span
                  className={`flex items-center gap-2.5 min-w-0 ${
                    sidebarCollapsed ? 'mx-auto' : ''
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-emerald-500' : ''
                    }`}
                  />
                  {!sidebarCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </span>
                {!sidebarCollapsed && typeof item.count === 'number' && (
                  <span
                    className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-black/[0.04] dark:bg-white/[0.05] text-[#5c5e66] dark:text-zinc-400'
                    }`}
                  >
                    {item.count.toLocaleString('tr-TR')}
                  </span>
                )}
              </button>
            )
          })}

          <div className="pt-3 mt-3 border-t border-black/[0.06] dark:border-white/[0.06] space-y-1">
            {!sidebarCollapsed && (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#5c5e66] dark:text-zinc-500">
                Üretim &amp; Araçlar
              </p>
            )}
            <button
              type="button"
              onClick={() => openPrintModal([])}
              title={sidebarCollapsed ? 'Matbaa Baskı' : undefined}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-zinc-100 hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <Printer
                className={`w-4 h-4 text-emerald-500 shrink-0 ${
                  sidebarCollapsed ? 'mx-auto' : ''
                }`}
              />
              {!sidebarCollapsed && <span className="truncate">Matbaa Baskı</span>}
            </button>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-2.5 border-t border-black/[0.08] dark:border-white/[0.08] space-y-1">
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Menüyü Genişlet"
              aria-label="Menüyü Genişlet"
              className="w-full flex items-center justify-center p-2 rounded-xl text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-zinc-100 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            title={sidebarCollapsed ? 'Web Sitesini Gör' : undefined}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-zinc-100 hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition-colors"
          >
            <ExternalLink
              className={`w-3.5 h-3.5 shrink-0 ${
                sidebarCollapsed ? 'mx-auto' : ''
              }`}
            />
            {!sidebarCollapsed && <span className="truncate">Web Sitesi</span>}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={sidebarCollapsed ? 'Çıkış Yap' : undefined}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-[#5c5e66] dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <LogOut
              className={`w-3.5 h-3.5 shrink-0 ${
                sidebarCollapsed ? 'mx-auto' : ''
              }`}
            />
            {!sidebarCollapsed && <span className="truncate">Çıkış Yap</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer (<1024px) */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#0d0d10] border-r border-black/[0.08] dark:border-white/[0.08] h-full flex flex-col shadow-2xl">
            <div className="h-16 shrink-0 box-border px-4 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-light.png"
                  alt="NFCPATCH"
                  className="h-7 w-auto object-contain block dark:hidden"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="NFCPATCH"
                  className="h-7 w-auto object-contain hidden dark:block"
                />
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-500">
                  v2
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Menüyü kapat"
                className="p-1.5 rounded-lg text-[#5c5e66] dark:text-zinc-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#5c5e66] dark:text-zinc-500">
                Çalışma Alanı
              </p>
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = activeView === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectView(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 font-semibold border border-emerald-500/20'
                        : 'text-[#5c5e66] dark:text-zinc-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span className="font-mono text-xs tabular-nums px-2 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.06]">
                        {item.count.toLocaleString('tr-TR')}
                      </span>
                    )}
                  </button>
                )
              })}

              <div className="pt-3 mt-3 border-t border-black/[0.06] dark:border-white/[0.06] space-y-1.5">
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#5c5e66] dark:text-zinc-500">
                  Hızlı İşlemler
                </p>
                <button
                  type="button"
                  onClick={() => openPrintModal([])}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#5c5e66] dark:text-zinc-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-emerald-500" />
                  <span>Matbaa Baskı (PDF)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false)
                    setIsBatchModalOpen(true)
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#5c5e66] dark:text-zinc-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-emerald-500" />
                  <span>Yeni Parti Üret</span>
                </button>
              </div>
            </nav>

            <div className="p-3 border-t border-black/[0.08] dark:border-white/[0.08] space-y-1">
              <Link
                href="/"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#5c5e66] dark:text-zinc-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Web Sitesine Git</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Çıkış Yap</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Bar (exact h-16 hairline border continuous with left sidebar) */}
        <header className="sticky top-0 z-20 h-16 shrink-0 box-border bg-white/90 dark:bg-[#09090b]/90 backdrop-blur-xl border-b border-black/[0.08] dark:border-white/[0.08] px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Navigasyon menüsünü aç"
              className="lg:hidden p-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.08] text-[#111114] dark:text-zinc-200 cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] truncate">
                {meta.title}
              </h1>
              <p className="hidden md:block text-[11px] text-[#5c5e66] dark:text-zinc-500 truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenActivate()}
              className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Hızlı Aktivasyon</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBatchModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 bg-white dark:bg-[#111114] hover:bg-black/[0.03] dark:hover:bg-[#18181b] text-[#111114] dark:text-zinc-200 border border-black/[0.09] dark:border-white/[0.09] font-medium px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Yeni Parti Üret</span>
            </button>

            <button
              type="button"
              onClick={() => openPrintModal([])}
              title="Matbaa Baskı (PDF)"
              className="hidden xl:inline-flex items-center gap-1.5 bg-white dark:bg-[#111114] hover:bg-black/[0.03] dark:hover:bg-[#18181b] text-[#111114] dark:text-zinc-200 border border-black/[0.09] dark:border-white/[0.09] font-medium px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Matbaa Baskı</span>
            </button>

            <ThemeToggle className="rounded-xl w-8 h-8" />

            <button
              type="button"
              onClick={() => triggerGlobalRefresh(true)}
              title="Verileri Yenile"
              aria-label="Verileri Yenile"
              className="w-8 h-8 inline-flex items-center justify-center rounded-xl bg-white dark:bg-[#111114] hover:bg-black/[0.03] dark:hover:bg-[#18181b] border border-black/[0.09] dark:border-white/[0.09] text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  refreshing ? 'animate-spin text-emerald-500' : ''
                }`}
              />
            </button>
          </div>
        </header>

        {/* Controlled-Width Center Workspace */}
        <main className="w-full max-w-[1360px] mx-auto px-3 sm:px-6 py-5 sm:py-6 flex-1 pb-24">
          {activeView === 'overview' && (
            <StatsOverview
              supabase={supabase}
              refreshKey={refreshKey}
              optimisticDelta={optimisticDelta}
              activeCardTypeFilter={cardTypeFilter}
              businesses={businesses}
              onMetricsLoaded={handleMetricsLoaded}
              onSelectStatus={handleSelectStatusFromOverview}
              onSelectCardType={handleSelectCardTypeFromOverview}
              onOpenBusinesses={() => handleSelectView('businesses')}
            />
          )}

          {activeView === 'products' && (
            <div className="space-y-4">
              {/* Compact Stock Summary Pills above Inventory */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-xs text-[#5c5e66] dark:text-zinc-400">
                    Toplam Stok
                  </span>
                  <span className="font-mono font-semibold text-sm tabular-nums text-[#111114] dark:text-[#fafafa]">
                    {effectiveMetrics.total_products.toLocaleString('tr-TR')}
                  </span>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-xs text-[#5c5e66] dark:text-zinc-400">
                    Aktif
                  </span>
                  <span className="font-mono font-semibold text-sm tabular-nums text-emerald-600 dark:text-emerald-400">
                    {effectiveMetrics.active_products.toLocaleString('tr-TR')}
                  </span>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-xs text-[#5c5e66] dark:text-zinc-400">
                    Boşta
                  </span>
                  <span className="font-mono font-semibold text-sm tabular-nums text-amber-600 dark:text-amber-400">
                    {effectiveMetrics.unassigned_products.toLocaleString('tr-TR')}
                  </span>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-xs text-[#5c5e66] dark:text-zinc-400">
                    Toplam Okutma
                  </span>
                  <span className="font-mono font-semibold text-sm tabular-nums text-[#111114] dark:text-[#fafafa]">
                    {effectiveMetrics.total_scans.toLocaleString('tr-TR')}
                  </span>
                </div>
              </div>

              <section className="bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-4 sm:p-5">
                <InventoryManager
                  supabase={supabase}
                  siteUrl={siteUrl}
                  metrics={effectiveMetrics}
                  businesses={businesses}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  cardTypeFilter={cardTypeFilter}
                  onCardTypeFilterChange={setCardTypeFilter}
                  refreshKey={refreshKey}
                  onMutated={() => triggerGlobalRefresh(false)}
                  onOptimisticMetricsDelta={handleOptimisticDelta}
                  onOpenActivate={handleOpenActivate}
                  onOpenEdit={handleOpenEdit}
                  onOpenTest={setTestingProduct}
                  onOpenBatch={() => setIsBatchModalOpen(true)}
                  onOpenPrintSelected={(ids) => openPrintModal(ids)}
                  onBusinessCreated={handleBusinessCreated}
                  showToast={showToast}
                />
              </section>
            </div>
          )}

          {activeView === 'businesses' && (
            <section className="bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-4 sm:p-5">
              <BusinessesTab
                supabase={supabase}
                siteUrl={siteUrl}
                businesses={businesses}
                loadingBusinesses={loadingBusinesses}
                refreshKey={refreshKey}
                onBusinessUpdated={handleBusinessUpdated}
                onQuickAddCard={handleQuickAddCardForBusiness}
                showToast={showToast}
              />
            </section>
          )}
        </main>
      </div>

      {/* Dynamic Smart Activation & Edit Drawer */}
      <ActivateDrawer
        isOpen={isActivateOpen}
        mode={drawerMode}
        onClose={() => {
          setIsActivateOpen(false)
          setActivatePreselectedProduct(null)
          setActivatePreselectedBizId(null)
        }}
        supabase={supabase}
        siteUrl={siteUrl}
        businesses={businesses}
        preselectedProduct={activatePreselectedProduct}
        preselectedBusinessId={activatePreselectedBizId}
        onActivated={(_, createdBiz) => {
          if (createdBiz) handleBusinessCreated(createdBiz)
          triggerGlobalRefresh(false)
        }}
        onOpenTest={setTestingProduct}
        showToast={showToast}
      />

      {/* Chunked Multi-Card Batch Product Generator Modal */}
      <BatchGenerateModal
        isOpen={isBatchModalOpen}
        onClose={() => setIsBatchModalOpen(false)}
        supabase={supabase}
        siteUrl={siteUrl}
        onGenerated={() => triggerGlobalRefresh(false)}
        showToast={showToast}
      />

      {/* Live QR Test Modal */}
      <LiveQrTestModal
        product={testingProduct}
        onClose={() => setTestingProduct(null)}
        siteUrl={siteUrl}
      />

      {/* Multi-Template Press-Ready PDF & CSV Export Modal */}
      <PrintExportModal
        isOpen={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false)
          setPrintSelectedIds([])
          setPrintProducts([])
        }}
        products={printProducts}
        selectedProductIds={printSelectedIds}
        loadingProducts={loadingPrintProducts}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
