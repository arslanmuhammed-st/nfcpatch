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
} from 'lucide-react'

const PAGE_SIZE = 25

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
  const [totalCount, setTotalCount] = useState<number>(0)
  const [page, setPage] = useState<number>(1)
  const [loading, setLoading] = useState<boolean>(true)
  const [fetchingPage, setFetchingPage] = useState<boolean>(false)

  // Search with 300ms server-side debounce
  const [searchInput, setSearchInput] = useState<string>('')
  const [debouncedSearch, setDebouncedSearch] = useState<string>('')

  // Row selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [bulkSubmitting, setBulkSubmitting] = useState<boolean>(false)
  const [isBulkAssignOpen, setIsBulkAssignOpen] = useState<boolean>(false)

  const fetchVersionRef = useRef(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Reset to page 1 when filters or search change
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

        let query = supabase
          .from('products')
          .select(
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
        } else {
          setProducts((data as unknown as Product[]) || [])
          setTotalCount(count ?? 0)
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

  // Optimistic single-row status toggle
  const handleToggleStatus = useCallback(
    async (product: Product) => {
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
          showToast(`${updatedCount} kart toplu olarak aktifleştirildi.`, 'success')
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
      {/* Toolbar Row 1: Status Filter Tabs & Debounced Server Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {filterTabs.map((tab) => {
            const isActive = statusFilter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onStatusFilterChange(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold shadow-xs'
                    : 'bg-[#f5f5f7] dark:bg-[#09090b] text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md ${
                    isActive
                      ? 'bg-black/15 dark:bg-black/20 text-white dark:text-zinc-950'
                      : 'bg-white dark:bg-[#18181b] text-[#6e6e73] dark:text-zinc-400'
                  }`}
                >
                  {tab.count.toLocaleString('tr-TR')}
                </span>
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#6e6e73] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Kod (0001, QR-0001) veya işletme ara..."
            className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl pl-10 pr-9 py-2 text-xs sm:text-sm text-[#1d1d1f] dark:text-[#fafafa] placeholder:text-[#6e6e73] dark:placeholder:text-zinc-500"
          />
          {fetchingPage && !loading && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10b981] absolute right-8 top-1/2 -translate-y-1/2" />
          )}
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Aramayı temizle"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6e6e73] dark:text-zinc-500 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Toolbar Row 2: Card Type Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onCardTypeFilterChange('all')}
          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border whitespace-nowrap transition-all cursor-pointer ${
            cardTypeFilter === 'all'
              ? 'bg-[#1d1d1f] dark:bg-[#fafafa] text-white dark:text-[#09090b] border-transparent'
              : 'bg-[#f5f5f7] dark:bg-[#09090b] text-[#6e6e73] dark:text-zinc-400 border-black/[0.08] dark:border-zinc-800 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
          }`}
        >
          Tüm Türler
        </button>

        {ALL_CARD_TYPES.map((ct) => {
          const meta = CARD_TYPE_META[ct]
          const isSelected = cardTypeFilter === ct
          return (
            <button
              key={ct}
              type="button"
              onClick={() => onCardTypeFilterChange(isSelected ? 'all' : ct)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border whitespace-nowrap transition-all cursor-pointer ${
                isSelected ? meta.pillActiveClass : `${meta.badgeClass} opacity-90 hover:opacity-100`
              }`}
            >
              <CardTypeIcon cardType={ct} className="w-3 h-3 shrink-0" />
              <span>{meta.shortLabel}</span>
            </button>
          )
        })}
      </div>

      {/* Skeleton Loading State */}
      {loading ? (
        <div className="border border-black/[0.08] dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="divide-y divide-black/[0.06] dark:divide-zinc-800">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="p-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded bg-black/[0.08] dark:bg-zinc-800" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-20 rounded bg-black/[0.08] dark:bg-zinc-800" />
                    <div className="h-3 w-14 rounded bg-black/[0.06] dark:bg-zinc-800/80" />
                  </div>
                </div>
                <div className="hidden sm:block h-5 w-20 rounded-full bg-black/[0.06] dark:bg-zinc-800" />
                <div className="hidden md:block h-4 w-44 rounded bg-black/[0.06] dark:bg-zinc-800" />
                <div className="flex items-center gap-2">
                  <div className="h-7 w-20 rounded-lg bg-black/[0.06] dark:bg-zinc-800" />
                  <div className="h-7 w-14 rounded-lg bg-black/[0.06] dark:bg-zinc-800" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : products.length === 0 ? (
        <div className="py-14 text-center space-y-3 border border-dashed border-black/[0.12] dark:border-zinc-800 rounded-xl bg-[#f5f5f7]/60 dark:bg-[#09090b]/50">
          <QrCode className="w-8 h-8 text-[#6e6e73] dark:text-zinc-600 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-[#1d1d1f] dark:text-zinc-300">
              {hasActiveFilters
                ? 'Filtreyle eşleşen ürün bulunamadı'
                : 'Henüz envanterde ürün bulunmuyor'}
            </p>
            <p className="text-xs text-[#6e6e73] dark:text-zinc-500">
              {hasActiveFilters
                ? 'Arama terimini temizleyin veya farklı bir durum/kart türü filtresi deneyin.'
                : '"Yeni Parti Üret" butonunu kullanarak ilk QR/NFC ürün partinizi oluşturabilirsiniz.'}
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
              className="inline-flex items-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer"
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
              <span>Yeni Parti Üret (0001 - 0100)</span>
            </button>
          )}
        </div>
      ) : (
        <div
          className={`space-y-4 transition-opacity duration-150 ${
            fetchingPage ? 'opacity-65' : 'opacity-100'
          }`}
        >
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto border border-black/[0.08] dark:border-zinc-800 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f5f5f7] dark:bg-[#09090b] border-b border-black/[0.08] dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400">
                  <th className="py-3 px-3 w-10">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={toggleSelectPage}
                      aria-label="Bu sayfadakilerin tümünü seç"
                      className="w-4 h-4 rounded accent-[#10b981] cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Kod</th>
                  <th className="py-3 px-3">Kart Türü</th>
                  <th className="py-3 px-3">Durum</th>
                  <th className="py-3 px-3">İşletme &amp; Hedef</th>
                  <th className="py-3 px-3 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-zinc-800 text-sm">
                {products.map((product) => {
                  const biz = getProductBusiness(product)
                  const isSelected = selectedIds.has(product.id)
                  const destPreview = getCardDestinationPreview(product)
                  return (
                    <tr
                      key={product.id}
                      className={`transition-colors duration-150 ${
                        isSelected
                          ? 'bg-emerald-50/70 dark:bg-emerald-500/5'
                          : 'hover:bg-[#f5f5f7]/80 dark:hover:bg-zinc-900/60'
                      }`}
                    >
                      <td className="py-3.5 px-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectProduct(product.id)}
                          aria-label={`${product.display_code} seç`}
                          className="w-4 h-4 rounded accent-[#10b981] cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-3 font-mono font-semibold text-[#1d1d1f] dark:text-[#fafafa] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{product.display_code}</span>
                          {product.nfc_type === 'anti_metal' && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300">
                              AM
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6e6e73] dark:text-zinc-500 font-normal">
                          /r/{product.product_code}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <CardTypeBadge cardType={product.card_type} />
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusBadge status={product.status} />
                      </td>
                      <td className="py-3.5 px-3 max-w-xs">
                        <div className="space-y-0.5">
                          {biz ? (
                            <div className="font-medium text-[#1d1d1f] dark:text-zinc-100 flex items-center gap-1.5 text-xs sm:text-sm">
                              <Building2 className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
                              <span className="truncate">{biz.business_name}</span>
                              {biz.city && (
                                <span className="text-[11px] text-[#6e6e73] dark:text-zinc-500 shrink-0">
                                  ({biz.city})
                                </span>
                              )}
                            </div>
                          ) : product.status === 'unassigned' ? (
                            <span className="text-xs text-[#6e6e73] dark:text-zinc-500 italic">
                              Henüz aktive edilmedi
                            </span>
                          ) : (
                            <span className="text-xs text-[#6e6e73] dark:text-zinc-400 font-medium">
                              Bağımsız Kart
                            </span>
                          )}
                          {product.status !== 'unassigned' && (
                            <p className="text-xs text-[#6e6e73] dark:text-zinc-400 truncate font-mono">
                              {destPreview}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {product.status === 'unassigned' ? (
                            <button
                              type="button"
                              onClick={() => onOpenActivate(product)}
                              className="inline-flex items-center gap-1 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                            >
                              <Zap className="w-3.5 h-3.5" />
                              <span>Aktive Et</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenEdit(product)}
                                className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-400" />
                                <span>Düzenle</span>
                              </button>
                              <button
                                type="button"
                                disabled={togglingId === product.id}
                                onClick={() => handleToggleStatus(product)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer disabled:opacity-50 ${
                                  product.status === 'active'
                                    ? 'bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/25'
                                    : 'bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
                                }`}
                              >
                                <Power className="w-3.5 h-3.5" />
                                <span>
                                  {product.status === 'active'
                                    ? 'Durdur'
                                    : 'Aktifleştir'}
                                </span>
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCopyNfcUrl(product)}
                            title={`NFC Chip URL Kopyala: ${siteUrl}/r/${product.product_code}?s=nfc`}
                            className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                          >
                            <Wifi className="w-3.5 h-3.5 text-[#f59e0b]" />
                            <span>NFC</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenTest(product)}
                            className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5 text-[#10b981]" />
                            <span>Test Et</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-3">
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={toggleSelectPage}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] cursor-pointer"
              >
                <CheckSquare className="w-4 h-4 text-[#10b981]" />
                <span>
                  {allOnPageSelected
                    ? 'Bu Sayfadaki Seçimi Kaldır'
                    : 'Bu Sayfadakilerin Tümünü Seç'}
                </span>
              </button>
              <span className="text-[11px] font-mono text-[#6e6e73] dark:text-zinc-500">
                {startItem}–{endItem} / {totalCount}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {products.map((product) => {
                const biz = getProductBusiness(product)
                const isSelected = selectedIds.has(product.id)
                const destPreview = getCardDestinationPreview(product)
                return (
                  <div
                    key={product.id}
                    className={`border rounded-xl p-4 space-y-3 transition-all duration-150 ${
                      isSelected
                        ? 'bg-emerald-50/60 dark:bg-emerald-500/5 border-[#10b981]'
                        : 'bg-[#f5f5f7] dark:bg-[#09090b] border-black/[0.08] dark:border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectProduct(product.id)}
                          aria-label={`${product.display_code} seç`}
                          className="w-4 h-4 rounded accent-[#10b981] cursor-pointer"
                        />
                        <span className="font-mono font-bold text-base text-[#1d1d1f] dark:text-[#fafafa]">
                          {product.display_code}
                        </span>
                        <CardTypeBadge cardType={product.card_type} short />
                      </div>
                      <StatusBadge status={product.status} />
                    </div>

                    {product.status !== 'unassigned' ? (
                      <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-lg p-2.5 space-y-1">
                        {biz && (
                          <div className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa] flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
                            <span>{biz.business_name}</span>
                            {biz.city && (
                              <span className="text-[#6e6e73] dark:text-zinc-500 font-normal">
                                ({biz.city})
                              </span>
                            )}
                          </div>
                        )}
                        <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400 font-mono truncate">
                          {destPreview}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-[#6e6e73] dark:text-zinc-500 italic">
                        Henüz aktive edilmedi (/r/{product.product_code})
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {product.status === 'unassigned' ? (
                        <button
                          type="button"
                          onClick={() => onOpenActivate(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Hemen Aktive Et</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenEdit(product)}
                            className="flex-1 inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-400" />
                            <span>Düzenle</span>
                          </button>
                          <button
                            type="button"
                            disabled={togglingId === product.id}
                            onClick={() => handleToggleStatus(product)}
                            className={`inline-flex items-center justify-center gap-1 py-2 px-3 rounded-lg text-xs border transition-colors cursor-pointer disabled:opacity-50 ${
                              product.status === 'active'
                                ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/25'
                                : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>
                              {product.status === 'active'
                                ? 'Durdur'
                                : 'Aktifleştir'}
                            </span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyNfcUrl(product)}
                        className="inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer"
                      >
                        <Wifi className="w-3.5 h-3.5 text-[#f59e0b]" />
                        <span>NFC</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenTest(product)}
                        className="inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#10b981]" />
                        <span>Test Et</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Server-Side Pagination Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-black/[0.06] dark:border-zinc-800">
            <p className="text-xs text-[#6e6e73] dark:text-zinc-400 font-mono tabular-nums">
              {startItem.toLocaleString('tr-TR')}–{endItem.toLocaleString('tr-TR')} /{' '}
              {totalCount.toLocaleString('tr-TR')} kart gösteriliyor (Sayfa {page}/{totalPages})
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || fetchingPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Önceki</span>
              </button>

              <span className="px-3 py-1.5 rounded-xl text-xs font-mono font-semibold bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] tabular-nums">
                {page} / {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || fetchingPage}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span>Sonraki</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-4xl bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-xl border border-black/[0.1] dark:border-zinc-700 rounded-2xl px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-full bg-[#10b981] text-white dark:text-zinc-950 text-xs font-bold font-mono tabular-nums">
              {selectedIds.size}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkSubmitting}
              onClick={() => setIsBulkAssignOpen(true)}
              className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Toplu İşletmeye Ata</span>
            </button>

            <button
              type="button"
              disabled={bulkSubmitting}
              onClick={() => handleBulkStatus('active')}
              className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 disabled:opacity-50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25 font-medium px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Toplu Aktifleştir</span>
            </button>

            <button
              type="button"
              disabled={bulkSubmitting}
              onClick={() => handleBulkStatus('disabled')}
              className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 disabled:opacity-50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/25 font-medium px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Toplu Pasife Al</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPrintSelected(Array.from(selectedIds))}
              className="inline-flex items-center gap-1.5 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#10b981]" />
              <span>Seçilenleri PDF İndir</span>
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
