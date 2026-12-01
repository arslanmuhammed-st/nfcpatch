'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  ALL_CARD_TYPES,
  Business,
  CardType,
  DashboardMetrics,
  Product,
  ProductStatus,
  getProductBusiness,
} from '@/types/database'
import { CARD_TYPE_META, getCardDestinationPreview } from '@/utils/cards'
import { CardTypeBadge, StatusBadge } from './shared'
import { ToastType } from './ToastContainer'
import BulkAssignModal from './BulkAssignModal'
import {
  Search,
  X,
  Building2,
  Zap,
  Edit3,
  Power,
  Wifi,
  QrCode,
  PlusCircle,
  ChevronLeft,
  ChevronRight,
  Printer,
  CheckSquare,
  Loader2,
  MoreHorizontal,
  Copy,
  KeyRound,
  Filter,
} from 'lucide-react'

const PAGE_SIZE = 25

interface ProductScanCounts {
  qr: number
  nfc: number
  total: number
}

interface InventoryManagerProps {
  supabase: SupabaseClient
  siteUrl: string
  metrics: DashboardMetrics
  businesses: Business[]
  statusFilter: 'all' | ProductStatus
  onStatusFilterChange: (status: 'all' | ProductStatus) => void
  cardTypeFilter: 'all' | CardType
  onCardTypeFilterChange: (cardType: 'all' | CardType) => void
  refreshKey: number
  onMutated: () => void
  onOptimisticMetricsDelta?: (delta: Partial<DashboardMetrics>) => void
  onOpenActivate: (product: Product) => void
  onOpenEdit: (product: Product) => void
  onOpenTest: (product: Product) => void
  onOpenBatch: () => void
  onOpenPrintSelected: (selectedIds: string[]) => void
  onBusinessCreated: (biz: Business) => void
  showToast: (message: string, type?: ToastType) => void
}

const InventoryManager = React.memo(function InventoryManager({
  supabase,
  siteUrl,
  metrics,
  businesses,
  statusFilter,
  onStatusFilterChange,
  cardTypeFilter,
  onCardTypeFilterChange,
  refreshKey,
  onMutated,
  onOptimisticMetricsDelta,
  onOpenActivate,
  onOpenEdit,
  onOpenTest,
  onOpenBatch,
  onOpenPrintSelected,
  onBusinessCreated,
  showToast,
}: InventoryManagerProps) {
  const [products, setProducts] = useState<Product[]>([])
  const [scanCountsMap, setScanCountsMap] = useState<
    Record<string, ProductScanCounts>
  >({})
  const [totalCount, setTotalCount] = useState<number>(0)
  const [page, setPage] = useState<number>(1)
  const [loading, setLoading] = useState<boolean>(true)
  const [fetchingPage, setFetchingPage] = useState<boolean>(false)

  // Search with 280ms server-side debounce
  const [searchInput, setSearchInput] = useState<string>('')
  const [debouncedSearch, setDebouncedSearch] = useState<string>('')

  // Row selection & overflow menu state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [bulkSubmitting, setBulkSubmitting] = useState<boolean>(false)
  const [isBulkAssignOpen, setIsBulkAssignOpen] = useState<boolean>(false)

  const fetchVersionRef = useRef(0)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 280)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Close row action dropdown on outside click or Escape; press '/' to focus search
  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null
      if (!target?.closest('[data-row-menu]')) {
        setOpenMenuId(null)
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenMenuId(null)
        if (document.activeElement === searchInputRef.current && searchInput) {
          setSearchInput('')
        }
        return
      }
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handleDocumentClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleDocumentClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [searchInput])

  useEffect(() => {
    setPage(1)
  }, [statusFilter, cardTypeFilter, debouncedSearch])

  const fetchPage = useCallback(
    async (targetPage: number, isInitialLoad = false) => {
      const version = ++fetchVersionRef.current
      if (isInitialLoad) setLoading(true)
      else setFetchingPage(true)

      try {
        const from = (targetPage - 1) * PAGE_SIZE
        const to = from + PAGE_SIZE - 1

        let matchedBusinessIds: string[] = []
        if (debouncedSearch) {
          const safeTerm = debouncedSearch.replace(/[,()]/g, ' ').trim()
          if (safeTerm) {
            const { data: matchingBiz } = await supabase
              .from('businesses')
              .select('id')
              .or(
                `business_name.ilike.%${safeTerm}%,city.ilike.%${safeTerm}%`
              )
              .limit(100)

            if (matchingBiz) {
              matchedBusinessIds = (matchingBiz as { id: string }[]).map(
                (b) => b.id
              )
            }
          }
        }

        let query = supabase.from('products').select(
          `
            id,
            product_code,
            display_code,
            card_type,
            target_url,
            card_payload,
            nfc_type,
            status,
            business_id,
            activated_at,
            created_at,
            businesses (
              id,
              business_name,
              google_review_url,
              city,
              notes,
              access_token,
              created_at
            )
          `,
          { count: 'exact' }
        )

        if (statusFilter !== 'all') {
          query = query.eq('status', statusFilter)
        }

        if (cardTypeFilter !== 'all') {
          query = query.eq('card_type', cardTypeFilter)
        }

        if (debouncedSearch) {
          const safeTerm = debouncedSearch.replace(/[,()]/g, ' ').trim()
          if (safeTerm) {
            const orParts = [
              `product_code.ilike.%${safeTerm}%`,
              `display_code.ilike.%${safeTerm}%`,
            ]
            if (matchedBusinessIds.length > 0) {
              orParts.push(`business_id.in.(${matchedBusinessIds.join(',')})`)
            }
            query = query.or(orParts.join(','))
          }
        }

        const { data, count, error } = await query
          .order('product_code', { ascending: true })
          .range(from, to)

        if (version !== fetchVersionRef.current) return

        if (error) {
          showToast(`Envanter yüklenemedi: ${error.message}`, 'error')
          return
        }

        const loadedRows = (data as unknown as Product[]) || []
        setProducts(loadedRows)
        setTotalCount(count ?? 0)

        // Fetch per-card QR / NFC scan counts for the visible 25 cards
        const visibleIds = loadedRows.map((p) => p.id)
        if (visibleIds.length > 0) {
          const { data: scanRows } = await supabase
            .from('scan_events')
            .select('product_id, source')
            .in('product_id', visibleIds)
            .limit(5000)

          if (version !== fetchVersionRef.current) return

          const nextCounts: Record<string, ProductScanCounts> = {}
          if (scanRows) {
            for (const ev of scanRows as {
              product_id: string
              source: string
            }[]) {
              if (!nextCounts[ev.product_id]) {
                nextCounts[ev.product_id] = { qr: 0, nfc: 0, total: 0 }
              }
              nextCounts[ev.product_id].total += 1
              if (ev.source === 'qr') nextCounts[ev.product_id].qr += 1
              else if (ev.source === 'nfc') nextCounts[ev.product_id].nfc += 1
            }
          }
          setScanCountsMap(nextCounts)
        } else {
          setScanCountsMap({})
        }
      } finally {
        if (version === fetchVersionRef.current) {
          setLoading(false)
          setFetchingPage(false)
        }
      }
    },
    [supabase, statusFilter, cardTypeFilter, debouncedSearch, showToast]
  )

  const hasLoadedOnceRef = useRef(false)
  useEffect(() => {
    const initial = !hasLoadedOnceRef.current
    hasLoadedOnceRef.current = true
    fetchPage(page, initial)
  }, [page, refreshKey, fetchPage])

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const startItem = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const endItem = Math.min(totalCount, page * PAGE_SIZE)

  useEffect(() => {
    if (page > totalPages && totalPages >= 1) {
      setPage(totalPages)
    }
  }, [page, totalPages])

  const handleToggleStatus = useCallback(
    async (product: Product) => {
      setOpenMenuId(null)
      if (product.status === 'unassigned') {
        onOpenActivate(product)
        return
      }

      const prevStatus = product.status
      const nextStatus: ProductStatus =
        prevStatus === 'active' ? 'disabled' : 'active'

      setTogglingId(product.id)
      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id ? { ...item, status: nextStatus } : item
        )
      )
      onOptimisticMetricsDelta?.({
        active_products: nextStatus === 'active' ? 1 : -1,
        disabled_products: nextStatus === 'disabled' ? 1 : -1,
      })

      try {
        const { error } = await supabase
          .from('products')
          .update({ status: nextStatus })
          .eq('id', product.id)

        if (error) {
          setProducts((prev) =>
            prev.map((item) =>
              item.id === product.id ? { ...item, status: prevStatus } : item
            )
          )
          onOptimisticMetricsDelta?.({
            active_products: nextStatus === 'active' ? -1 : 1,
            disabled_products: nextStatus === 'disabled' ? -1 : 1,
          })
          showToast(`Durum güncellenemedi: ${error.message}`, 'error')
          return
        }

        showToast(
          `${product.display_code} ${
            nextStatus === 'active' ? 'aktifleştirildi' : 'pasife alındı'
          }.`,
          'success'
        )
        onMutated()
      } finally {
        setTogglingId(null)
      }
    },
    [supabase, onOpenActivate, onOptimisticMetricsDelta, onMutated, showToast]
  )

  const handleCopyRedirectUrl = useCallback(
    async (product: Product) => {
      const url = `${siteUrl}/r/${product.product_code}`
      try {
        await navigator.clipboard.writeText(url)
        showToast(`Link kopyalandı: ${url}`, 'success')
      } catch {
        showToast('Panoya kopyalama başarısız oldu.', 'error')
      }
    },
    [siteUrl, showToast]
  )

  const handleCopyNfcUrl = useCallback(
    async (product: Product) => {
      const nfcUrl = `${siteUrl}/r/${product.product_code}?s=nfc`
      try {
        await navigator.clipboard.writeText(nfcUrl)
        showToast(`NFC URL kopyalandı: ${nfcUrl}`, 'success')
      } catch {
        showToast('Panoya kopyalama başarısız oldu.', 'error')
      }
    },
    [siteUrl, showToast]
  )

  const handleCopyCustomerPortal = useCallback(
    async (biz: Business | null) => {
      setOpenMenuId(null)
      if (!biz?.access_token) {
        showToast(
          'Bu işletmenin müşteri paneli linki henüz oluşturulmamış.',
          'info'
        )
        return
      }
      const portalUrl = `${siteUrl}/b/${biz.access_token}`
      try {
        await navigator.clipboard.writeText(portalUrl)
        showToast(`Müşteri paneli linki kopyalandı: ${portalUrl}`, 'success')
      } catch {
        showToast('Panel linki kopyalanamadı.', 'error')
      }
    },
    [siteUrl, showToast]
  )

  const toggleSelectProduct = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const allOnPageSelected =
    products.length > 0 && products.every((p) => selectedIds.has(p.id))

  const toggleSelectPage = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allOnPageSelected) {
        for (const p of products) next.delete(p.id)
      } else {
        for (const p of products) next.add(p.id)
      }
      return next
    })
  }, [allOnPageSelected, products])

  const handleBulkStatus = useCallback(
    async (targetStatus: 'active' | 'disabled') => {
      const ids = Array.from(selectedIds)
      if (ids.length === 0) return

      setBulkSubmitting(true)
      const previousSnapshot = products

      try {
        if (targetStatus === 'active') {
          const { data: updatedRows, error } = await supabase
            .from('products')
            .update({ status: 'active' })
            .in('id', ids)
            .or('business_id.not.is.null,target_url.not.is.null')
            .select('id')

          if (error) {
            showToast(`Toplu aktifleştirme hatası: ${error.message}`, 'error')
            return
          }

          const updatedCount = updatedRows?.length ?? 0
          if (updatedCount === 0) {
            showToast(
              'Aktifleştirmek için önce işletme veya hedef tanımlı kart seçin.',
              'info'
            )
            return
          }

          const updatedSet = new Set(
            (updatedRows as { id: string }[]).map((r) => r.id)
          )
          setProducts((prev) =>
            prev.map((item) =>
              updatedSet.has(item.id) ? { ...item, status: 'active' } : item
            )
          )
          showToast(
            `${updatedCount} kart toplu olarak aktifleştirildi.`,
            'success'
          )
        } else {
          setProducts((prev) =>
            prev.map((item) =>
              selectedIds.has(item.id) ? { ...item, status: 'disabled' } : item
            )
          )

          const { error } = await supabase
            .from('products')
            .update({ status: 'disabled' })
            .in('id', ids)

          if (error) {
            setProducts(previousSnapshot)
            showToast(`Toplu pasife alma hatası: ${error.message}`, 'error')
            return
          }

          showToast(`${ids.length} kart toplu olarak pasife alındı.`, 'success')
        }

        setSelectedIds(new Set())
        onMutated()
      } finally {
        setBulkSubmitting(false)
      }
    },
    [selectedIds, products, supabase, onMutated, showToast]
  )

  const filterTabs: {
    key: 'all' | ProductStatus
    label: string
    count: number
  }[] = [
    { key: 'all', label: 'Tümü', count: metrics.total_products },
    { key: 'unassigned', label: 'Boşta', count: metrics.unassigned_products },
    { key: 'active', label: 'Aktif', count: metrics.active_products },
    { key: 'disabled', label: 'Pasif', count: metrics.disabled_products },
  ]

  const hasActiveFilters =
    Boolean(debouncedSearch) || statusFilter !== 'all' || cardTypeFilter !== 'all'

  return (
    <div className="space-y-3">
      {/* Unified Single-Row Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        {/* Left: Segmented Status Tabs */}
        <div className="inline-flex items-center bg-[#f5f5f7] dark:bg-[#09090b] p-0.5 rounded-xl border border-black/[0.08] dark:border-zinc-800 overflow-x-auto max-w-full">
          {filterTabs.map((tab) => {
            const isActive = statusFilter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onStatusFilterChange(tab.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold shadow-2xs'
                    : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.2 rounded ${
                    isActive
                      ? 'bg-black/15 text-white dark:text-zinc-950'
                      : 'bg-white dark:bg-[#18181b] text-[#6e6e73] dark:text-zinc-400'
                  }`}
                >
                  {tab.count.toLocaleString('tr-TR')}
                </span>
              </button>
            )
          })}
        </div>

        {/* Middle + Right: Compact Card Type Selector & Instant Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 lg:justify-end">
          <div className="relative sm:w-48 shrink-0">
            <Filter className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Kart Türü Filtresi"
              value={cardTypeFilter}
              onChange={(e) =>
                onCardTypeFilterChange(e.target.value as 'all' | CardType)
              }
              className="w-full appearance-none bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl pl-8 pr-7 py-1.5 text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] cursor-pointer"
            >
              <option value="all">
                Tüm Türler ({metrics.total_products})
              </option>
              {ALL_CARD_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {CARD_TYPE_META[ct].shortLabel} (
                  {metrics.card_type_breakdown[ct] ?? 0})
                </option>
              ))}
            </select>
            {cardTypeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => onCardTypeFilterChange('all')}
                title="Tür filtresini temizle"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6e6e73] hover:text-[#1d1d1f] dark:hover:text-[#fafafa] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="relative flex-1 lg:max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Kod veya işletme ara... (/)"
              className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl pl-8 pr-8 py-1.5 text-xs text-[#1d1d1f] dark:text-[#fafafa] placeholder:text-[#6e6e73] dark:placeholder:text-zinc-500"
            />
            {fetchingPage && !loading && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10b981] absolute right-7 top-1/2 -translate-y-1/2" />
            )}
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Aramayı temizle"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6e6e73] dark:text-zinc-500 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Skeleton Loading State */}
      {loading ? (
        <div className="border border-black/[0.08] dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="divide-y divide-black/[0.06] dark:divide-zinc-800">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="px-3 py-2.5 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded bg-black/[0.08] dark:bg-zinc-800" />
                  <div className="space-y-1">
                    <div className="h-3.5 w-16 rounded bg-black/[0.08] dark:bg-zinc-800" />
                    <div className="h-2.5 w-12 rounded bg-black/[0.06] dark:bg-zinc-800/80" />
                  </div>
                </div>
                <div className="hidden sm:block h-5 w-16 rounded-full bg-black/[0.06] dark:bg-zinc-800" />
                <div className="hidden md:block h-4 w-44 rounded bg-black/[0.06] dark:bg-zinc-800" />
                <div className="flex items-center gap-1.5">
                  <div className="h-7 w-16 rounded-lg bg-black/[0.06] dark:bg-zinc-800" />
                  <div className="h-7 w-12 rounded-lg bg-black/[0.06] dark:bg-zinc-800" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : products.length === 0 ? (
        <div className="py-12 text-center space-y-2.5 border border-dashed border-black/[0.12] dark:border-zinc-800 rounded-xl bg-[#f5f5f7]/60 dark:bg-[#09090b]/50">
          <QrCode className="w-7 h-7 text-[#6e6e73] dark:text-zinc-600 mx-auto" />
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[#1d1d1f] dark:text-zinc-300">
              {hasActiveFilters
                ? 'Filtreyle eşleşen kart bulunamadı'
                : 'Henüz envanterde kart bulunmuyor'}
            </p>
            <p className="text-xs text-[#6e6e73] dark:text-zinc-500">
              {hasActiveFilters
                ? 'Arama terimini temizleyin veya farklı bir filtre seçin.'
                : '"Parti Üret" butonuyla ilk QR/NFC partinizi oluşturabilirsiniz.'}
            </p>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput('')
                onStatusFilterChange('all')
                onCardTypeFilterChange('all')
              }}
              className="inline-flex items-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-3.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              Filtreleri Sıfırla
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenBatch}
              className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-3.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Yeni Parti Üret</span>
            </button>
          )}
        </div>
      ) : (
        <div
          className={`space-y-3 transition-opacity duration-150 ${
            fetchingPage ? 'opacity-65' : 'opacity-100'
          }`}
        >
          {/* Desktop Compact Table View */}
          <div className="hidden md:block border border-black/[0.08] dark:border-zinc-800 rounded-xl overflow-visible">
            <div className="overflow-x-auto lg:overflow-visible">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f5f5f7] dark:bg-[#09090b] border-b border-black/[0.08] dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400">
                    <th className="py-2.5 pl-3 pr-2 w-9 rounded-tl-xl">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={toggleSelectPage}
                        aria-label="Bu sayfadakilerin tümünü seç"
                        className="w-3.5 h-3.5 rounded accent-[#10b981] cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 px-2.5">Kod</th>
                    <th className="py-2.5 px-2.5">Tür</th>
                    <th className="py-2.5 px-2.5">Durum</th>
                    <th className="py-2.5 px-2.5">İşletme &amp; Hedef</th>
                    <th className="py-2.5 px-2.5">Okutma</th>
                    <th className="py-2.5 pl-2.5 pr-3 text-right rounded-tr-xl">
                      İşlemler
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-zinc-800 text-xs">
                  {products.map((product, rowIdx) => {
                    const biz = getProductBusiness(product)
                    const isSelected = selectedIds.has(product.id)
                    const destPreview = getCardDestinationPreview(product)
                    const scans = scanCountsMap[product.id]
                    const isMenuOpen = openMenuId === product.id
                    const openUpward =
                      products.length >= 4 && rowIdx >= products.length - 3

                    return (
                      <tr
                        key={product.id}
                        className={`transition-colors duration-100 ${
                          isSelected
                            ? 'bg-emerald-50/70 dark:bg-emerald-500/5'
                            : 'hover:bg-[#f5f5f7]/80 dark:hover:bg-zinc-900/60'
                        }`}
                      >
                        <td className="py-2.5 pl-3 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectProduct(product.id)}
                            aria-label={`${product.display_code} seç`}
                            className="w-3.5 h-3.5 rounded accent-[#10b981] cursor-pointer"
                          />
                        </td>

                        {/* Kod: Clickable quick-copy */}
                        <td className="py-2.5 px-2.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleCopyRedirectUrl(product)}
                            title={`Tıkla & kopyala: ${siteUrl}/r/${product.product_code}`}
                            className="group text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-1 font-mono font-bold text-[13px] text-[#1d1d1f] dark:text-[#fafafa] group-hover:text-[#10b981] transition-colors">
                              <span>{product.display_code}</span>
                              {product.nfc_type === 'anti_metal' && (
                                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 font-semibold">
                                  AM
                                </span>
                              )}
                              <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#10b981] transition-opacity" />
                            </div>
                            <div className="text-[10px] font-mono text-[#6e6e73] dark:text-zinc-500">
                              /r/{product.product_code}
                            </div>
                          </button>
                        </td>

                        {/* Tür */}
                        <td className="py-2.5 px-2.5 whitespace-nowrap">
                          <CardTypeBadge cardType={product.card_type} short />
                        </td>

                        {/* Durum */}
                        <td className="py-2.5 px-2.5 whitespace-nowrap">
                          <StatusBadge status={product.status} />
                        </td>

                        {/* İşletme & Hedef */}
                        <td className="py-2.5 px-2.5 max-w-[230px] lg:max-w-[280px]">
                          {biz ? (
                            <div className="flex items-center gap-1 text-xs font-semibold text-[#1d1d1f] dark:text-zinc-100">
                              <span className="truncate">{biz.business_name}</span>
                              {biz.city && (
                                <span className="text-[10px] font-normal text-[#6e6e73] dark:text-zinc-500 shrink-0">
                                  · {biz.city}
                                </span>
                              )}
                            </div>
                          ) : product.status === 'unassigned' ? (
                            <span className="text-[11px] text-[#6e6e73] dark:text-zinc-500 italic">
                              Atanmamış stok
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-[#6e6e73] dark:text-zinc-400">
                              Bağımsız Kart
                            </span>
                          )}
                          {product.status !== 'unassigned' && (
                            <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400 truncate font-mono mt-0.5">
                              {destPreview}
                            </p>
                          )}
                        </td>

                        {/* Okutma (Compact QR / NFC Badge) */}
                        <td className="py-2.5 px-2.5 whitespace-nowrap">
                          {scans && scans.total > 0 ? (
                            <div
                              title={`Toplam ${scans.total} okutma (QR: ${scans.qr}, NFC: ${scans.nfc})`}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.06] dark:border-zinc-800 font-mono text-[11px] tabular-nums"
                            >
                              <span className="inline-flex items-center gap-0.5 text-[#059669] dark:text-emerald-400 font-semibold">
                                <QrCode className="w-2.5 h-2.5" />
                                {scans.qr}
                              </span>
                              <span className="text-black/20 dark:text-zinc-700">
                                /
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-[#f59e0b] font-semibold">
                                <Wifi className="w-2.5 h-2.5" />
                                {scans.nfc}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[11px] font-mono text-[#6e6e73]/70 dark:text-zinc-600 tabular-nums">
                              0 / 0
                            </span>
                          )}
                        </td>

                        {/* İşlemler */}
                        <td className="py-2.5 pl-2.5 pr-3 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {product.status === 'unassigned' ? (
                              <button
                                type="button"
                                onClick={() => onOpenActivate(product)}
                                className="inline-flex items-center gap-1 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-2.5 py-1.5 rounded-lg text-[11px] transition-colors cursor-pointer"
                              >
                                <Zap className="w-3 h-3" />
                                <span>Aktive Et</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onOpenEdit(product)}
                                className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 font-medium px-2.5 py-1.5 rounded-lg text-[11px] transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3 text-[#6e6e73] dark:text-zinc-400" />
                                <span>Düzenle</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenTest(product)}
                              title="Canlı QR Test Et"
                              className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2 py-1.5 rounded-lg text-[11px] transition-colors cursor-pointer"
                            >
                              <QrCode className="w-3 h-3 text-[#10b981]" />
                              <span>Test</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyNfcUrl(product)}
                              title={`NFC Kopyala: ${siteUrl}/r/${product.product_code}?s=nfc`}
                              className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2 py-1.5 rounded-lg text-[11px] transition-colors cursor-pointer"
                            >
                              <Wifi className="w-3 h-3 text-[#f59e0b]" />
                              <span>NFC</span>
                            </button>

                            {/* Secondary Actions Overflow Menu (•••) */}
                            <div className="relative" data-row-menu>
                              <button
                                type="button"
                                aria-label="Diğer işlemler"
                                onClick={() =>
                                  setOpenMenuId(isMenuOpen ? null : product.id)
                                }
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  isMenuOpen
                                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                                    : 'bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400 border-black/[0.08] dark:border-zinc-800'
                                }`}
                              >
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </button>

                              {isMenuOpen && (
                                <div
                                  className={`absolute right-0 z-40 w-48 bg-white dark:bg-[#18181b] border border-black/[0.1] dark:border-zinc-700 rounded-xl shadow-xl py-1 text-left ${
                                    openUpward
                                      ? 'bottom-full mb-1'
                                      : 'top-full mt-1'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      handleCopyRedirectUrl(product)
                                    }}
                                    className="w-full px-3 py-2 text-xs text-[#1d1d1f] dark:text-zinc-200 hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5 text-[#10b981]" />
                                    <span>Kart Linkini Kopyala</span>
                                  </button>

                                  {product.status !== 'unassigned' && (
                                    <button
                                      type="button"
                                      disabled={togglingId === product.id}
                                      onClick={() => handleToggleStatus(product)}
                                      className={`w-full px-3 py-2 text-xs hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer disabled:opacity-50 ${
                                        product.status === 'active'
                                          ? 'text-rose-600 dark:text-rose-400'
                                          : 'text-emerald-600 dark:text-emerald-400'
                                      }`}
                                    >
                                      <Power className="w-3.5 h-3.5" />
                                      <span>
                                        {product.status === 'active'
                                          ? 'Kartı Durdur (Pasif)'
                                          : 'Kartı Aktifleştir'}
                                      </span>
                                    </button>
                                  )}

                                  {biz && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopyCustomerPortal(biz)
                                      }
                                      className="w-full px-3 py-2 text-xs text-[#1d1d1f] dark:text-zinc-200 hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
                                    >
                                      <KeyRound className="w-3.5 h-3.5 text-[#10b981]" />
                                      <span>Müşteri Paneli Linki</span>
                                    </button>
                                  )}

                                  <div className="my-1 border-t border-black/[0.06] dark:border-zinc-800" />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      onOpenPrintSelected([product.id])
                                    }}
                                    className="w-full px-3 py-2 text-xs text-[#1d1d1f] dark:text-zinc-200 hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-[#10b981]" />
                                    <span>PDF İndir (Tekli)</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Compact Swipe-Friendly Cards */}
          <div className="md:hidden space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <button
                type="button"
                onClick={toggleSelectPage}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6e6e73] dark:text-zinc-400 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5 text-[#10b981]" />
                <span>
                  {allOnPageSelected ? 'Seçimi Kaldır' : 'Sayfayı Seç'}
                </span>
              </button>
              <span className="text-[11px] font-mono text-[#6e6e73] dark:text-zinc-500">
                {startItem}–{endItem} / {totalCount}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {products.map((product) => {
                const biz = getProductBusiness(product)
                const isSelected = selectedIds.has(product.id)
                const destPreview = getCardDestinationPreview(product)
                const scans = scanCountsMap[product.id]

                return (
                  <div
                    key={product.id}
                    className={`border rounded-xl p-3 space-y-2.5 transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/60 dark:bg-emerald-500/5 border-[#10b981]'
                        : 'bg-[#f5f5f7] dark:bg-[#09090b] border-black/[0.08] dark:border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectProduct(product.id)}
                          aria-label={`${product.display_code} seç`}
                          className="w-4 h-4 rounded accent-[#10b981] cursor-pointer shrink-0"
                        />
                        <button
                          type="button"
                          onClick={() => handleCopyRedirectUrl(product)}
                          className="font-mono font-bold text-sm text-[#1d1d1f] dark:text-[#fafafa] hover:text-[#10b981] cursor-pointer"
                        >
                          {product.display_code}
                        </button>
                        <CardTypeBadge cardType={product.card_type} short />
                      </div>
                      <StatusBadge status={product.status} />
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#18181b] border border-black/[0.06] dark:border-zinc-800 rounded-lg px-2.5 py-2">
                      <div className="min-w-0 flex-1">
                        {biz ? (
                          <div className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa] truncate">
                            {biz.business_name}
                            {biz.city && (
                              <span className="text-[#6e6e73] dark:text-zinc-500 font-normal">
                                {' '}
                                · {biz.city}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-[#6e6e73] dark:text-zinc-500 italic">
                            {product.status === 'unassigned'
                              ? `Atanmamış (/r/${product.product_code})`
                              : 'Bağımsız Kart'}
                          </div>
                        )}
                        {product.status !== 'unassigned' && (
                          <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400 font-mono truncate">
                            {destPreview}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.06] dark:border-zinc-800 tabular-nums">
                        <span className="text-[#059669] dark:text-emerald-400">
                          QR {scans?.qr ?? 0}
                        </span>
                        <span className="mx-1 text-black/20 dark:text-zinc-700">
                          /
                        </span>
                        <span className="text-amber-600 dark:text-[#f59e0b]">
                          NFC {scans?.nfc ?? 0}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {product.status === 'unassigned' ? (
                        <button
                          type="button"
                          onClick={() => onOpenActivate(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-1.5 px-2.5 rounded-lg text-xs cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Aktive Et</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenEdit(product)}
                            className="flex-1 inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 py-1.5 px-2.5 rounded-lg text-xs cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-400" />
                            <span>Düzenle</span>
                          </button>
                          <button
                            type="button"
                            disabled={togglingId === product.id}
                            onClick={() => handleToggleStatus(product)}
                            className={`inline-flex items-center justify-center p-1.5 rounded-lg border cursor-pointer disabled:opacity-50 ${
                              product.status === 'active'
                                ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/25'
                                : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/25'
                            }`}
                            title={
                              product.status === 'active'
                                ? 'Durdur'
                                : 'Aktifleştir'
                            }
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyNfcUrl(product)}
                        className="inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 py-1.5 px-2.5 rounded-lg text-xs cursor-pointer"
                      >
                        <Wifi className="w-3.5 h-3.5 text-[#f59e0b]" />
                        <span>NFC</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenTest(product)}
                        className="inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 py-1.5 px-2.5 rounded-lg text-xs cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#10b981]" />
                        <span>Test</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenPrintSelected([product.id])}
                        title="PDF İndir"
                        className="inline-flex items-center justify-center bg-white dark:bg-[#18181b] text-[#6e6e73] dark:text-zinc-400 border border-black/[0.08] dark:border-zinc-800 p-1.5 rounded-lg cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#10b981]" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Server-Side Pagination Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-2 border-t border-black/[0.06] dark:border-zinc-800">
            <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400 font-mono tabular-nums">
              {startItem.toLocaleString('tr-TR')}–
              {endItem.toLocaleString('tr-TR')} /{' '}
              {totalCount.toLocaleString('tr-TR')} kart (Sayfa {page}/
              {totalPages})
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1 || fetchingPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Önceki</span>
              </button>

              <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] tabular-nums">
                {page} / {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || fetchingPage}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span>Sonraki</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-4xl bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-xl border border-black/[0.1] dark:border-zinc-700 rounded-2xl px-4 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-[#10b981] text-white dark:text-zinc-950 text-xs font-bold font-mono tabular-nums">
              {selectedIds.size}
            </span>
            <span className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
              Kart Seçili
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] underline cursor-pointer"
            >
              Temizle
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={bulkSubmitting}
              onClick={() => setIsBulkAssignOpen(true)}
              className="inline-flex items-center gap-1 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>İşletmeye Ata</span>
            </button>

            <button
              type="button"
              disabled={bulkSubmitting}
              onClick={() => handleBulkStatus('active')}
              className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 disabled:opacity-50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25 font-medium px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Aktifleştir</span>
            </button>

            <button
              type="button"
              disabled={bulkSubmitting}
              onClick={() => handleBulkStatus('disabled')}
              className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 disabled:opacity-50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/25 font-medium px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Pasife Al</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPrintSelected(Array.from(selectedIds))}
              className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#10b981]" />
              <span>PDF İndir</span>
            </button>
          </div>
        </div>
      )}

      {/* Bulk Assign Modal */}
      <BulkAssignModal
        isOpen={isBulkAssignOpen}
        onClose={() => setIsBulkAssignOpen(false)}
        supabase={supabase}
        selectedIds={Array.from(selectedIds)}
        businesses={businesses}
        onAssigned={(createdBiz) => {
          if (createdBiz) onBusinessCreated(createdBiz)
          setSelectedIds(new Set())
          setIsBulkAssignOpen(false)
          onMutated()
        }}
        showToast={showToast}
      />
    </div>
  )
})

export default InventoryManager
