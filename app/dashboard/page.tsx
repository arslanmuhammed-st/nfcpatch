'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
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
  LogOut,
  PlusCircle,
  Zap,
  Printer,
  RefreshCw,
  QrCode,
  Building2,
} from 'lucide-react'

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

export default function DashboardPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://nfcpatch.link'
  ).replace(/\/$/, '')

  // Workspace view & filter state
  const [viewMode, setViewMode] = useState<'products' | 'businesses'>('products')
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all')
  const [cardTypeFilter, setCardTypeFilter] = useState<'all' | CardType>('all')
  const [refreshKey, setRefreshKey] = useState<number>(0)
  const [refreshing, setRefreshing] = useState<boolean>(false)

  // Shared lightweight directory & metrics state
  const [metrics, setMetrics] = useState<DashboardMetrics>(INITIAL_METRICS)
  const [optimisticDelta, setOptimisticDelta] = useState<
    Partial<DashboardMetrics> | undefined
  >(undefined)
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [loadingBusinesses, setLoadingBusinesses] = useState<boolean>(true)

  // Drawers & Modals state
  const [isActivateOpen, setIsActivateOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState<'activate' | 'edit'>('activate')
  const [activatePreselectedProduct, setActivatePreselectedProduct] =
    useState<Product | null>(null)
  const [activatePreselectedBizId, setActivatePreselectedBizId] = useState<
    string | null
  >(null)

  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false)
  const [testingProduct, setTestingProduct] = useState<Product | null>(null)

  // Print Export Modal state (lazily loads lightweight print records only when opened)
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

  useEffect(() => {
    fetchBusinesses()
  }, [fetchBusinesses, refreshKey])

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

  // Lazily fetch minimal product rows (including card_type) for PrintExportModal
  const openPrintModal = useCallback(
    async (selectedIds: string[] = []) => {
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

  const handleSelectStatusFromKpi = useCallback(
    (status: 'all' | ProductStatus) => {
      setViewMode('products')
      setStatusFilter(status)
    },
    []
  )

  const handleSelectCardTypeFromOverview = useCallback(
    (ct: 'all' | CardType) => {
      setViewMode('products')
      setCardTypeFilter(ct)
    },
    []
  )

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] flex flex-col transition-colors duration-200">
      {/* Compact Single-Row Sticky Command Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#09090b]/92 backdrop-blur-xl border-b border-black/[0.08] dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          {/* Left: Brand Logo + Subtle v2 Pill */}
          <div className="flex items-center gap-2 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-light.png"
              alt="NFCPATCH"
              className="h-7 sm:h-8 w-auto object-contain block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NFCPATCH"
              className="h-7 sm:h-8 w-auto object-contain hidden dark:block"
            />
            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/25 text-[#059669] dark:text-emerald-400 leading-none">
              v2
            </span>
          </div>

          {/* Right: Compact Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => handleOpenActivate()}
              className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-2.5 sm:px-3 py-1.5 rounded-lg text-xs shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xs:inline sm:inline">Hızlı Aktivasyon</span>
              <span className="xs:hidden sm:hidden">Aktive Et</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBatchModalOpen(true)}
              title="Yeni Parti Üret"
              className="inline-flex items-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
              <span className="hidden md:inline">Parti Üret</span>
            </button>

            <button
              type="button"
              onClick={() => openPrintModal([])}
              title="Matbaa PDF Çıktısı"
              className="inline-flex items-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
              <span className="hidden md:inline">Matbaa PDF</span>
            </button>

            <div className="hidden sm:block h-5 w-px bg-black/[0.08] dark:bg-zinc-800 mx-0.5" />

            <ThemeToggle className="rounded-lg !p-1.5" />

            <button
              type="button"
              onClick={() => triggerGlobalRefresh(true)}
              title="Verileri Yenile"
              aria-label="Verileri Yenile"
              className="p-1.5 rounded-lg bg-white dark:bg-[#18181b] hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#10b981]' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Çıkış Yap"
              aria-label="Çıkış Yap"
              className="inline-flex items-center gap-1 bg-white dark:bg-[#18181b] hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:border-rose-200 dark:hover:border-rose-500/30 hover:text-rose-600 dark:hover:text-rose-300 text-[#6e6e73] dark:text-zinc-400 border border-black/[0.08] dark:border-zinc-800 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline">Çıkış</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 space-y-3.5 flex-1 pb-24">
        {/* 1. Compact KPI Strip + Collapsible Analytics & Live Feed */}
        <StatsOverview
          supabase={supabase}
          refreshKey={refreshKey}
          optimisticDelta={optimisticDelta}
          activeCardTypeFilter={cardTypeFilter}
          onMetricsLoaded={handleMetricsLoaded}
          onSelectStatus={handleSelectStatusFromKpi}
          onSelectCardType={handleSelectCardTypeFromOverview}
        />

        {/* 2. Primary Workspace Card (Envanter | İşletmeler) */}
        <section className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-3.5 sm:p-4 space-y-3.5 shadow-xs dark:shadow-none">
          {/* Compact Workspace Switcher */}
          <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] dark:border-zinc-800 pb-3">
            <div className="inline-flex items-center bg-[#f5f5f7] dark:bg-[#09090b] p-0.5 rounded-xl border border-black/[0.08] dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setViewMode('products')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'products'
                    ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] shadow-xs dark:shadow-none'
                    : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                }`}
              >
                <QrCode className="w-3.5 h-3.5 text-[#10b981]" />
                <span>Kart Envanteri</span>
                <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-[#f5f5f7] dark:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                  {metrics.total_products.toLocaleString('tr-TR')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('businesses')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'businesses'
                    ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] shadow-xs dark:shadow-none'
                    : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 text-[#10b981]" />
                <span>İşletmeler</span>
                <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-[#f5f5f7] dark:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                  {businesses.length.toLocaleString('tr-TR')}
                </span>
              </button>
            </div>

            <div className="text-[11px] text-[#6e6e73] dark:text-zinc-500 hidden sm:block">
              {viewMode === 'products'
                ? 'Koda tıklayarak yönlendirme linkini kopyalayabilirsiniz'
                : 'Müşteri paneli (/b/token), WhatsApp raporu ve anlık link düzenleme'}
            </div>
          </div>

          {viewMode === 'products' ? (
            <InventoryManager
              supabase={supabase}
              siteUrl={siteUrl}
              metrics={metrics}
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
          ) : (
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
          )}
        </section>
      </main>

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
