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
import { CardTypeBadge, CardTypeIcon, StatusBadge } from './shared'
import { ToastType } from './ToastContainer'
import BulkAssignModal from './BulkAssignModal'
import CardDetailDrawer from './CardDetailDrawer'
import {
  EmptyState,
  Pagination,
  Skeleton,
} from '@/components/ui/primitives'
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
  Printer,
  CheckSquare,
  Loader2,
  MoreHorizontal,
  Copy,
  KeyRound,
  Eye,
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

  // Selection, detail drawer & row overflow menu
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [detailProduct, setDetailProduct] = useState<Product | null>(null)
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

  // Keep detailProduct synchronized after status edits/refreshes
  useEffect(() => {
    if (!detailProduct) return
    const updated = products.find((p) => p.id === detailProduct.id)
    if (updated) {
      setDetailProduct(updated)
    }
  }, [products, detailProduct])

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

        // Fetch per-card QR / NFC scan counts for the visible page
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

  const copyWithToast = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text)
        showToast(`${label} kopyalandı: ${text}`, 'success')
      } catch {
        showToast('Panoya kopyalama başarısız oldu.', 'error')
      }
    },
    [showToast]
  )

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
    <div className="space-y-4">
      {/* Filters & Search Toolbar (Zero Overflow on Mobile) */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Status Filter Chips (Horizontal Scrollable on Mobile) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {filterTabs.map((tab) => {
              const isActive = statusFilter === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onStatusFilterChange(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold border-transparent'
                      : 'bg-black/[0.03] dark:bg-[#09090b] text-[#5c5e66] dark:text-zinc-400 border-black/[0.08] dark:border-white/[0.08] hover:text-[#111114] dark:hover:text-zinc-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums px-1.5 py-0.2 rounded-md ${
                      isActive
                        ? 'bg-black/15 text-white dark:text-zinc-950'
                        : 'bg-white dark:bg-[#18181b] text-[#5c5e66] dark:text-zinc-400'
                    }`}
                  >
                    {tab.count.toLocaleString('tr-TR')}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#5c5e66] dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Kod (QR-0001) veya işletme ara... (/)"
              className="w-full bg-black/[0.03] dark:bg-[#09090b] border border-black/[0.09] dark:border-white/[0.09] focus:border-[#10b981] focus:outline-none rounded-xl pl-9 pr-9 py-2 text-xs sm:text-[13px] text-[#111114] dark:text-[#fafafa] placeholder:text-[#5c5e66] dark:placeholder:text-zinc-500"
            />
            {fetchingPage && !loading && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500 absolute right-8 top-1/2 -translate-y-1/2" />
            )}
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Aramayı temizle"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5c5e66] dark:text-zinc-500 hover:text-[#111114] dark:hover:text-[#fafafa] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Platform Filter Chips (Horizontal Scrollable Rail) */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => onCardTypeFilterChange('all')}
            className={`px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
              cardTypeFilter === 'all'
                ? 'bg-[#111114] dark:bg-[#fafafa] text-white dark:text-[#09090b] border-transparent font-semibold'
                : 'bg-black/[0.03] dark:bg-[#09090b] text-[#5c5e66] dark:text-zinc-400 border-black/[0.08] dark:border-white/[0.08] hover:text-[#111114] dark:hover:text-zinc-200'
            }`}
          >
            Tüm Platformlar
          </button>

          {ALL_CARD_TYPES.map((ct) => {
            const meta = CARD_TYPE_META[ct]
            const count = metrics.card_type_breakdown[ct] ?? 0
            const isSelected = cardTypeFilter === ct
            return (
              <button
                key={ct}
                type="button"
                onClick={() => onCardTypeFilterChange(isSelected ? 'all' : ct)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  isSelected
                    ? `${meta.pillActiveClass} font-semibold`
                    : `${meta.badgeClass} opacity-90 hover:opacity-100`
                }`}
              >
                <CardTypeIcon cardType={ct} className="w-3 h-3 shrink-0" />
                <span>{meta.shortLabel}</span>
                <span className="font-mono text-[10px] tabular-nums opacity-80">
                  {count}
                </span>
              </button>
            )
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('')
                onStatusFilterChange('all')
                onCardTypeFilterChange('all')
              }}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-zinc-100 whitespace-nowrap cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
              <span>Filtreleri Temizle</span>
            </button>
          )}
        </div>
      </div>

      {/* Skeleton Loading State */}
      {loading ? (
        <div className="border border-black/[0.08] dark:border-white/[0.08] rounded-xl overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.06]">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="px-4 py-3.5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="w-4 h-4 rounded" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-14" />
                </div>
              </div>
              <Skeleton className="hidden sm:block h-5 w-20 rounded-full" />
              <Skeleton className="hidden md:block h-4 w-48" />
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<QrCode className="w-5 h-5" />}
          title={
            hasActiveFilters
              ? 'Filtreyle eşleşen kart bulunamadı'
              : 'Henüz envanterde kart bulunmuyor'
          }
          description={
            hasActiveFilters
              ? 'Arama terimini temizleyin veya farklı bir durum/platform filtresi seçin.'
              : '"Yeni Parti Üret" butonuyla ilk NFC & QR kart partinizi oluşturabilirsiniz.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('')
                  onStatusFilterChange('all')
                  onCardTypeFilterChange('all')
                }}
                className="inline-flex items-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#111114] dark:text-[#fafafa] border border-black/[0.09] dark:border-white/[0.09] font-medium px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer"
              >
                Filtreleri Sıfırla
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenBatch}
                className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Yeni Parti Üret</span>
              </button>
            )
          }
        />
      ) : (
        <div
          className={`space-y-4 transition-opacity duration-150 ${
            fetchingPage ? 'opacity-65' : 'opacity-100'
          }`}
        >
          {/* Desktop Spacious High-Readability Table */}
          <div className="hidden md:block border border-black/[0.08] dark:border-white/[0.08] rounded-xl overflow-visible">
            <div className="overflow-x-auto lg:overflow-visible">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-black/[0.025] dark:bg-[#0c0c0f] border-b border-black/[0.07] dark:border-white/[0.07] text-[11px] font-semibold uppercase tracking-wider text-[#5c5e66] dark:text-zinc-400">
                    <th className="py-3 pl-3.5 pr-2 w-10 rounded-tl-xl">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={toggleSelectPage}
                        aria-label="Bu sayfadakilerin tümünü seç"
                        className="w-4 h-4 rounded accent-[#10b981] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3">Kart ID</th>
                    <th className="py-3 px-3">Platform</th>
                    <th className="py-3 px-3">Durum</th>
                    <th className="py-3 px-3">İşletme &amp; Hedef</th>
                    <th className="py-3 px-3">Okutma</th>
                    <th className="py-3 pl-3 pr-3.5 text-right rounded-tr-xl">
                      İşlemler
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.06] text-[13px]">
                  {products.map((product, rowIdx) => {
                    const biz = getProductBusiness(product)
                    const isSelected = selectedIds.has(product.id)
                    const isInspected = detailProduct?.id === product.id
                    const destPreview = getCardDestinationPreview(product)
                    const scans = scanCountsMap[product.id]
                    const isMenuOpen = openMenuId === product.id
                    const openUpward =
                      products.length >= 4 && rowIdx >= products.length - 3

                    return (
                      <tr
                        key={product.id}
                        onClick={() => setDetailProduct(product)}
                        className={`transition-colors duration-100 cursor-pointer ${
                          isInspected
                            ? 'bg-emerald-500/[0.08]'
                            : isSelected
                              ? 'bg-emerald-500/[0.05]'
                              : 'hover:bg-black/[0.025] dark:hover:bg-white/[0.025]'
                        }`}
                      >
                        <td
                          className="py-3.5 pl-3.5 pr-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectProduct(product.id)}
                            aria-label={`${product.display_code} seç`}
                            className="w-4 h-4 rounded accent-[#10b981] cursor-pointer"
                          />
                        </td>

                        {/* Card ID */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                copyWithToast(
                                  `${siteUrl}/r/${product.product_code}`,
                                  'Kart linki'
                                )
                              }}
                              title={`Tıkla & kopyala: ${siteUrl}/r/${product.product_code}`}
                              className="group inline-flex items-center gap-1.5 font-mono font-semibold text-sm text-[#111114] dark:text-[#fafafa] hover:text-emerald-500 transition-colors cursor-pointer"
                            >
                              <span>{product.display_code}</span>
                              <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 text-emerald-500 transition-opacity" />
                            </button>
                            {product.nfc_type === 'anti_metal' && (
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black/[0.06] dark:bg-white/[0.08] text-[#5c5e66] dark:text-zinc-300 font-medium">
                                AM
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-[#5c5e66] dark:text-zinc-500 mt-0.5">
                            /r/{product.product_code}
                          </div>
                        </td>

                        {/* Platform */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <CardTypeBadge cardType={product.card_type} short />
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <StatusBadge status={product.status} />
                        </td>

                        {/* Business & Destination */}
                        <td className="py-3.5 px-3 max-w-[260px] lg:max-w-[320px]">
                          {biz ? (
                            <div className="flex items-center gap-1.5 font-medium text-[#111114] dark:text-zinc-100">
                              <span className="truncate">{biz.business_name}</span>
                              {biz.city && (
                                <span className="text-[11px] font-normal text-[#5c5e66] dark:text-zinc-500 shrink-0">
                                  · {biz.city}
                                </span>
                              )}
                            </div>
                          ) : product.status === 'unassigned' ? (
                            <span className="text-xs text-[#5c5e66] dark:text-zinc-500 italic">
                              Henüz atanmadı
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-[#5c5e66] dark:text-zinc-400">
                              Bağımsız Kart
                            </span>
                          )}
                          {product.status !== 'unassigned' && (
                            <p className="text-xs text-[#5c5e66] dark:text-zinc-400 truncate font-mono mt-0.5">
                              {destPreview}
                            </p>
                          )}
                        </td>

                        {/* Read Count (QR / NFC) */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {scans && scans.total > 0 ? (
                            <div
                              title={`Toplam ${scans.total} okutma — QR: ${scans.qr}, NFC: ${scans.nfc}`}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/[0.03] dark:bg-[#09090b] border border-black/[0.07] dark:border-white/[0.07] font-mono text-xs tabular-nums"
                            >
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                                <QrCode className="w-3 h-3" />
                                {scans.qr}
                              </span>
                              <span className="text-black/20 dark:text-zinc-700">
                                /
                              </span>
                              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                                <Wifi className="w-3 h-3" />
                                {scans.nfc}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs font-mono text-[#5c5e66]/70 dark:text-zinc-600 tabular-nums">
                              0 / 0
                            </span>
                          )}
                        </td>

                        {/* Actions: 1 Primary Action + Clean Overflow Menu */}
                        <td
                          className="py-3.5 pl-3 pr-3.5 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1.5">
                            {product.status === 'unassigned' ? (
                              <button
                                type="button"
                                onClick={() => onOpenActivate(product)}
                                className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                              >
                                <Zap className="w-3.5 h-3.5" />
                                <span>Aktive Et</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onOpenEdit(product)}
                                className="inline-flex items-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-black/[0.04] dark:hover:bg-white/[0.07] text-[#111114] dark:text-zinc-200 border border-black/[0.09] dark:border-white/[0.09] font-medium px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-[#5c5e66] dark:text-zinc-400" />
                                <span>Düzenle</span>
                              </button>
                            )}

                            {/* Clean ••• Overflow Menu */}
                            <div className="relative" data-row-menu>
                              <button
                                type="button"
                                aria-label="Diğer kart işlemleri"
                                onClick={() =>
                                  setOpenMenuId(isMenuOpen ? null : product.id)
                                }
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  isMenuOpen
                                    ? 'bg-[#111114] dark:bg-[#fafafa] text-white dark:text-[#09090b] border-transparent'
                                    : 'bg-white dark:bg-[#18181b] hover:bg-black/[0.04] dark:hover:bg-white/[0.07] text-[#5c5e66] dark:text-zinc-400 border-black/[0.09] dark:border-white/[0.09]'
                                }`}
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>

                              {isMenuOpen && (
                                <div
                                  className={`absolute right-0 z-40 w-52 bg-white dark:bg-[#18181b] border border-black/[0.1] dark:border-white/[0.12] rounded-xl shadow-2xl py-1.5 text-left ${
                                    openUpward
                                      ? 'bottom-full mb-1.5'
                                      : 'top-full mt-1.5'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      setDetailProduct(product)
                                    }}
                                    className="w-full px-3 py-2 text-xs text-[#111114] dark:text-zinc-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>Kart Detaylarını Gör</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      onOpenTest(product)
                                    }}
                                    className="w-full px-3 py-2 text-xs text-[#111114] dark:text-zinc-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                                  >
                                    <QrCode className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>Canlı QR Test Et</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      copyWithToast(
                                        `${siteUrl}/r/${product.product_code}?s=nfc`,
                                        'NFC URL'
                                      )
                                    }}
                                    className="w-full px-3 py-2 text-xs text-[#111114] dark:text-zinc-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                                  >
                                    <Wifi className="w-3.5 h-3.5 text-amber-500" />
                                    <span>NFC URL Kopyala</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      copyWithToast(
                                        `${siteUrl}/r/${product.product_code}`,
                                        'Kart linki'
                                      )
                                    }}
                                    className="w-full px-3 py-2 text-xs text-[#111114] dark:text-zinc-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5 text-[#5c5e66] dark:text-zinc-400" />
                                    <span>Linki Kopyala</span>
                                  </button>

                                  {biz?.access_token && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        copyWithToast(
                                          `${siteUrl}/b/${biz.access_token}`,
                                          'Müşteri paneli linki'
                                        )
                                      }}
                                      className="w-full px-3 py-2 text-xs text-[#111114] dark:text-zinc-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                                    >
                                      <KeyRound className="w-3.5 h-3.5 text-emerald-500" />
                                      <span>Müşteri Paneli Linki</span>
                                    </button>
                                  )}

                                  <div className="my-1 border-t border-black/[0.06] dark:border-white/[0.07]" />

                                  {product.status !== 'unassigned' && (
                                    <button
                                      type="button"
                                      disabled={togglingId === product.id}
                                      onClick={() => handleToggleStatus(product)}
                                      className={`w-full px-3 py-2 text-xs hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer disabled:opacity-50 ${
                                        product.status === 'active'
                                          ? 'text-rose-600 dark:text-rose-400'
                                          : 'text-emerald-600 dark:text-emerald-400'
                                      }`}
                                    >
                                      <Power className="w-3.5 h-3.5" />
                                      <span>
                                        {product.status === 'active'
                                          ? 'Durdur (Pasif)'
                                          : 'Aktifleştir'}
                                      </span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      onOpenPrintSelected([product.id])
                                    }}
                                    className="w-full px-3 py-2 text-xs text-[#111114] dark:text-zinc-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-emerald-500" />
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

          {/* Mobile Touch-Friendly Card List (360px - 767px) */}
          <div className="md:hidden space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <button
                type="button"
                onClick={toggleSelectPage}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5e66] dark:text-zinc-400 cursor-pointer"
              >
                <CheckSquare className="w-4 h-4 text-emerald-500" />
                <span>
                  {allOnPageSelected ? 'Seçimi Kaldır' : 'Sayfayı Seç'}
                </span>
              </button>
              <span className="text-xs font-mono tabular-nums text-[#5c5e66] dark:text-zinc-500">
                {startItem}–{endItem} / {totalCount}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {products.map((product) => {
                const biz = getProductBusiness(product)
                const isSelected = selectedIds.has(product.id)
                const destPreview = getCardDestinationPreview(product)
                const scans = scanCountsMap[product.id]

                return (
                  <div
                    key={product.id}
                    onClick={() => setDetailProduct(product)}
                    className={`border rounded-2xl p-3.5 space-y-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/[0.06] border-emerald-500/50'
                        : 'bg-black/[0.02] dark:bg-[#0c0c0f] border-black/[0.08] dark:border-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => toggleSelectProduct(product.id)}
                          aria-label={`${product.display_code} seç`}
                          className="w-4 h-4 rounded accent-[#10b981] cursor-pointer shrink-0"
                        />
                        <span className="font-mono font-bold text-sm text-[#111114] dark:text-[#fafafa]">
                          {product.display_code}
                        </span>
                        <CardTypeBadge cardType={product.card_type} short />
                      </div>
                      <StatusBadge status={product.status} />
                    </div>

                    <div className="bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-white/[0.07] rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        {biz ? (
                          <p className="text-xs font-semibold text-[#111114] dark:text-[#fafafa] truncate">
                            {biz.business_name}
                            {biz.city && (
                              <span className="text-[#5c5e66] dark:text-zinc-500 font-normal">
                                {' '}
                                · {biz.city}
                              </span>
                            )}
                          </p>
                        ) : (
                          <p className="text-xs text-[#5c5e66] dark:text-zinc-500 italic">
                            {product.status === 'unassigned'
                              ? `Atanmamış (/r/${product.product_code})`
                              : 'Bağımsız Kart'}
                          </p>
                        )}
                        {product.status !== 'unassigned' && (
                          <p className="text-[11px] text-[#5c5e66] dark:text-zinc-400 font-mono truncate mt-0.5">
                            {destPreview}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 font-mono text-[11px] px-2 py-0.5 rounded-lg bg-black/[0.03] dark:bg-[#09090b] border border-black/[0.06] dark:border-white/[0.07] tabular-nums">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          QR {scans?.qr ?? 0}
                        </span>
                        <span className="mx-1 text-black/20 dark:text-zinc-700">
                          /
                        </span>
                        <span className="text-amber-600 dark:text-amber-400">
                          NFC {scans?.nfc ?? 0}
                        </span>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {product.status === 'unassigned' ? (
                        <button
                          type="button"
                          onClick={() => onOpenActivate(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2 px-3 rounded-xl text-xs cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Aktive Et</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenEdit(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 bg-white dark:bg-[#18181b] text-[#111114] dark:text-zinc-200 border border-black/[0.09] dark:border-white/[0.09] font-medium py-2 px-3 rounded-xl text-xs cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#5c5e66] dark:text-zinc-400" />
                          <span>Düzenle</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          copyWithToast(
                            `${siteUrl}/r/${product.product_code}?s=nfc`,
                            'NFC URL'
                          )
                        }
                        className="inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] text-[#111114] dark:text-zinc-300 border border-black/[0.09] dark:border-white/[0.09] py-2 px-3 rounded-xl text-xs cursor-pointer"
                      >
                        <Wifi className="w-3.5 h-3.5 text-amber-500" />
                        <span>NFC</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDetailProduct(product)}
                        className="inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] text-[#111114] dark:text-zinc-300 border border-black/[0.09] dark:border-white/[0.09] py-2 px-3 rounded-xl text-xs cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Detay</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Server-Side Pagination */}
          <Pagination
            page={page}
            totalPages={totalPages}
            startItem={startItem}
            endItem={endItem}
            totalCount={totalCount}
            disabled={fetchingPage}
            onPageChange={setPage}
            itemLabel="kart"
          />
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-4xl bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-xl border border-black/[0.12] dark:border-white/[0.12] rounded-2xl px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#10b981] text-white dark:text-zinc-950 text-xs font-bold font-mono tabular-nums">
              {selectedIds.size}
            </span>
            <span className="text-xs font-semibold text-[#111114] dark:text-[#fafafa]">
              Kart Seçili
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-[#fafafa] underline cursor-pointer"
            >
              Temizle
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={bulkSubmitting}
              onClick={() => setIsBulkAssignOpen(true)}
              className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>İşletmeye Ata</span>
            </button>

            <button
              type="button"
              disabled={bulkSubmitting}
              onClick={() => handleBulkStatus('active')}
              className="inline-flex items-center gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-50 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 font-medium px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Aktifleştir</span>
            </button>

            <button
              type="button"
              disabled={bulkSubmitting}
              onClick={() => handleBulkStatus('disabled')}
              className="inline-flex items-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-50 text-rose-700 dark:text-rose-300 border border-rose-500/25 font-medium px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Pasife Al</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPrintSelected(Array.from(selectedIds))}
              className="inline-flex items-center gap-1.5 bg-black/[0.04] dark:bg-[#09090b] hover:bg-black/[0.08] dark:hover:bg-white/[0.08] text-[#111114] dark:text-[#fafafa] border border-black/[0.09] dark:border-white/[0.09] font-medium px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-500" />
              <span>PDF İndir</span>
            </button>
          </div>
        </div>
      )}

      {/* Right-Side Card Detail Drawer */}
      <CardDetailDrawer
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        supabase={supabase}
        siteUrl={siteUrl}
        initialCounts={detailProduct ? scanCountsMap[detailProduct.id] : undefined}
        togglingStatus={Boolean(detailProduct && togglingId === detailProduct.id)}
        onActivate={onOpenActivate}
        onEdit={onOpenEdit}
        onTest={onOpenTest}
        onToggleStatus={handleToggleStatus}
        onPrintSingle={(id) => onOpenPrintSelected([id])}
        onCopyText={copyWithToast}
      />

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
