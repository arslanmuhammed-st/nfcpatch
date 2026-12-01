'use client'

import React, { useState, useEffect, useCallback } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Business, Product } from '@/types/database'
import { normalizeUrl } from './shared'
import { ToastType } from './ToastContainer'
import {
  Zap,
  X,
  AlertCircle,
  Loader2,
  CheckCircle2,
  QrCode,
  Search,
  Copy,
  Check,
  Building2,
  Sparkles,
} from 'lucide-react'

interface ActivateDrawerProps {
  isOpen: boolean
  onClose: () => void
  supabase: SupabaseClient
  siteUrl: string
  businesses: Business[]
  preselectedProduct?: Product | null
  preselectedBusinessId?: string | null
  onActivated: (product: Product, createdBusiness?: Business) => void
  onOpenTest: (product: Product) => void
  showToast: (message: string, type?: ToastType) => void
}

const ActivateDrawer = React.memo(function ActivateDrawer({
  isOpen,
  onClose,
  supabase,
  siteUrl,
  businesses,
  preselectedProduct,
  preselectedBusinessId,
  onActivated,
  onOpenTest,
  showToast,
}: ActivateDrawerProps) {
  const [unassignedOptions, setUnassignedOptions] = useState<Product[]>([])
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [cardSearch, setCardSearch] = useState('')
  const [selectedProductId, setSelectedProductId] = useState('')

  const [businessMode, setBusinessMode] = useState<'new' | 'existing'>('new')
  const [selectedBusinessId, setSelectedBusinessId] = useState('')
  const [newBusinessName, setNewBusinessName] = useState('')
  const [newGoogleReviewUrl, setNewGoogleReviewUrl] = useState('')
  const [newCity, setNewCity] = useState('İzmir')
  const [newNotes, setNewNotes] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successProduct, setSuccessProduct] = useState<Product | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  const loadUnassignedCards = useCallback(
    async (query = '') => {
      setLoadingOptions(true)
      try {
        let req = supabase
          .from('products')
          .select(
            'id, product_code, display_code, nfc_type, status, business_id, activated_at, created_at'
          )
          .eq('status', 'unassigned')
          .order('product_code', { ascending: true })
          .limit(60)

        const trimmed = query.trim()
        if (trimmed) {
          req = req.or(
            `product_code.ilike.%${trimmed}%,display_code.ilike.%${trimmed}%`
          )
        }

        const { data } = await req
        const rows = (data as Product[]) || []
        setUnassignedOptions(rows)

        setSelectedProductId((current) => {
          if (preselectedProduct) return preselectedProduct.id
          if (current && rows.some((r) => r.id === current)) return current
          return rows[0]?.id || ''
        })
      } finally {
        setLoadingOptions(false)
      }
    },
    [supabase, preselectedProduct]
  )

  useEffect(() => {
    if (!isOpen) return

    setError(null)
    setSuccessProduct(null)
    setCopiedLink(false)
    setCardSearch('')
    setNewBusinessName('')
    setNewGoogleReviewUrl('')
    setNewCity('İzmir')
    setNewNotes('')

    if (preselectedBusinessId) {
      setBusinessMode('existing')
      setSelectedBusinessId(preselectedBusinessId)
    } else {
      setBusinessMode(businesses.length > 0 ? 'new' : 'new')
      setSelectedBusinessId(businesses[0]?.id || '')
    }

    if (preselectedProduct) {
      setSelectedProductId(preselectedProduct.id)
      setUnassignedOptions([preselectedProduct])
    } else {
      loadUnassignedCards('')
    }
  }, [
    isOpen,
    preselectedProduct,
    preselectedBusinessId,
    businesses,
    loadUnassignedCards,
  ])

  // Debounced server-side search for unassigned cards inside the drawer
  useEffect(() => {
    if (!isOpen || preselectedProduct) return
    const timer = setTimeout(() => {
      loadUnassignedCards(cardSearch)
    }, 250)
    return () => clearTimeout(timer)
  }, [cardSearch, isOpen, preselectedProduct, loadUnassignedCards])

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, submitting, onClose])

  if (!isOpen) return null

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    if (!selectedProductId) {
      setError('Lütfen aktive edilecek bir boşta kart kodu seçin.')
      return
    }

    setSubmitting(true)
    try {
      let targetBusinessId = selectedBusinessId
      let createdBizRecord: Business | undefined

      if (businessMode === 'new') {
        const cleanName = newBusinessName.trim()
        const cleanUrl = newGoogleReviewUrl.trim()
        if (!cleanName || !cleanUrl) {
          setError('İşletme adı ve Google Yorum linki zorunludur.')
          setSubmitting(false)
          return
        }

        const { data: createdBiz, error: bizErr } = await supabase
          .from('businesses')
          .insert({
            business_name: cleanName,
            google_review_url: normalizeUrl(cleanUrl),
            city: newCity.trim() || 'İzmir',
            notes: newNotes.trim() || null,
          })
          .select('*')
          .single()

        if (bizErr || !createdBiz) {
          setError(
            `İşletme kaydedilemedi: ${bizErr?.message || 'Bilinmeyen hata'}`
          )
          setSubmitting(false)
          return
        }

        targetBusinessId = createdBiz.id
        createdBizRecord = createdBiz as Business
      } else if (!targetBusinessId) {
        setError('Lütfen listeden bir işletme seçin.')
        setSubmitting(false)
        return
      }

      const { data: updatedProduct, error: prodErr } = await supabase
        .from('products')
        .update({
          status: 'active',
          business_id: targetBusinessId,
          activated_at: new Date().toISOString(),
        })
        .eq('id', selectedProductId)
        .select(
          `
          id,
          product_code,
          display_code,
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
            created_at
          )
        `
        )
        .single()

      if (prodErr || !updatedProduct) {
        setError(
          `Ürün aktive edilemedi: ${prodErr?.message || 'Bilinmeyen hata'}`
        )
        setSubmitting(false)
        return
      }

      const typedProduct = updatedProduct as unknown as Product
      setSuccessProduct(typedProduct)
      showToast(`${typedProduct.display_code} başarıyla aktive edildi!`, 'success')
      onActivated(typedProduct, createdBizRecord)
    } catch {
      setError('Aktivasyon sırasında beklenmeyen bir hata oluştu.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCopySuccessUrl() {
    if (!successProduct) return
    const url = `${siteUrl}/r/${successProduct.product_code}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      showToast('Kart yönlendirme linki kopyalandı.', 'success')
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      showToast('Link kopyalanamadı.', 'error')
    }
  }

  function handleActivateAnother() {
    setSuccessProduct(null)
    setError(null)
    setSelectedProductId('')
    loadUnassignedCards('')
  }

  const targetBusinessPreview =
    businessMode === 'existing'
      ? businesses.find((b) => b.id === selectedBusinessId)
      : null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-sm flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saha Hızlı Aktivasyon"
        className="w-full max-w-lg bg-white dark:bg-[#18181b] border-l border-black/[0.08] dark:border-zinc-800 h-full flex flex-col shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between bg-[#f5f5f7]/70 dark:bg-zinc-900/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-[#10b981] flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                30 Saniyede Saha Aktivasyonu
              </h2>
              <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400">
                Boşta kartı işletmeye bağla ve anında yayına al
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {successProduct ? (
            <div className="py-8 space-y-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-[#10b981] flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 text-[11px] font-semibold">
                  <Sparkles className="w-3 h-3" />
                  Aktivasyon Tamamlandı
                </div>
                <h3 className="text-xl font-bold text-[#1d1d1f] dark:text-[#fafafa] font-mono">
                  {successProduct.display_code}
                </h3>
                <p className="text-xs text-[#6e6e73] dark:text-zinc-400 max-w-sm mx-auto">
                  Kart şu andan itibaren doğrudan işletmenin Google Değerlendirme sayfasına yönlendiriyor.
                </p>
              </div>

              <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3.5 flex items-center justify-between gap-2 text-left">
                <span className="text-xs font-mono text-[#10b981] break-all">
                  {siteUrl}/r/{successProduct.product_code}
                </span>
                <button
                  type="button"
                  onClick={handleCopySuccessUrl}
                  className="shrink-0 p-2 rounded-lg bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-200 hover:border-[#10b981] cursor-pointer"
                  title="Linki Kopyala"
                >
                  {copiedLink ? (
                    <Check className="w-4 h-4 text-[#10b981]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const prod = successProduct
                    onClose()
                    onOpenTest(prod)
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-5 py-3 rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Canlı QR Testi Aç ({successProduct.display_code})</span>
                </button>

                {!preselectedProduct && (
                  <button
                    type="button"
                    onClick={handleActivateAnother}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Başka Bir Kart Aktive Et</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full px-5 py-2.5 rounded-xl text-xs font-medium text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          ) : (
            <form id="activate-drawer-form" onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-3 rounded-xl text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Step 1: Card Selection */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400">
                    1. Kart Seçimi
                  </label>
                  {!preselectedProduct && (
                    <span className="text-[11px] font-mono text-[#6e6e73] dark:text-zinc-500">
                      {unassignedOptions.length} boşta kart
                    </span>
                  )}
                </div>

                {preselectedProduct ? (
                  <div className="bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 rounded-xl p-3.5 flex items-center justify-between">
                    <div>
                      <div className="font-mono font-bold text-sm text-[#1d1d1f] dark:text-[#fafafa]">
                        {preselectedProduct.display_code}
                      </div>
                      <div className="text-[11px] font-mono text-[#6e6e73] dark:text-zinc-400">
                        /r/{preselectedProduct.product_code}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-200">
                      {preselectedProduct.nfc_type === 'anti_metal'
                        ? 'Anti-Metal'
                        : 'Standart'}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={cardSearch}
                        onChange={(e) => setCardSearch(e.target.value)}
                        placeholder="Kart kodu ara (örn: 0042 veya QR-0042)..."
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl pl-9 pr-3 py-2 text-xs text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                      />
                    </div>

                    {loadingOptions ? (
                      <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#6e6e73] dark:text-zinc-400 bg-[#f5f5f7] dark:bg-[#09090b] rounded-xl border border-black/[0.08] dark:border-zinc-800">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10b981]" />
                        <span>Boşta kartlar yükleniyor...</span>
                      </div>
                    ) : unassignedOptions.length === 0 ? (
                      <div className="bg-amber-50 dark:bg-[#f59e0b]/10 border border-amber-200 dark:border-[#f59e0b]/25 text-amber-800 dark:text-amber-300 rounded-xl p-3 text-xs">
                        Eşleşen boşta kart bulunamadı. Önce yeni parti üretin veya aramayı temizleyin.
                      </div>
                    ) : (
                      <select
                        value={selectedProductId}
                        onChange={(e) => setSelectedProductId(e.target.value)}
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                      >
                        {unassignedOptions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.display_code} (
                            {p.nfc_type === 'anti_metal'
                              ? 'Anti-Metal'
                              : 'Standart'}
                            ) — /r/{p.product_code}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>

              {/* Step 2: Business Assignment */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400">
                  2. İşletme Bağlantısı
                </label>

                <div className="grid grid-cols-2 gap-1.5 bg-[#f5f5f7] dark:bg-[#09090b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setBusinessMode('new')}
                    className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      businessMode === 'new'
                        ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 shadow-xs dark:shadow-none'
                        : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                    }`}
                  >
                    + Yeni İşletme Ekle
                  </button>
                  <button
                    type="button"
                    onClick={() => setBusinessMode('existing')}
                    className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      businessMode === 'existing'
                        ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 shadow-xs dark:shadow-none'
                        : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                    }`}
                  >
                    Mevcut İşletme ({businesses.length})
                  </button>
                </div>

                {businessMode === 'new' ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        İşletme Adı *
                      </label>
                      <input
                        type="text"
                        required
                        value={newBusinessName}
                        onChange={(e) => setNewBusinessName(e.target.value)}
                        placeholder="Örn: Alsancak Kahve Dünyası"
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        Google Yorum / Değerlendirme Linki *
                      </label>
                      <input
                        type="text"
                        required
                        value={newGoogleReviewUrl}
                        onChange={(e) => setNewGoogleReviewUrl(e.target.value)}
                        placeholder="https://g.page/r/.../review"
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                          Şehir
                        </label>
                        <input
                          type="text"
                          value={newCity}
                          onChange={(e) => setNewCity(e.target.value)}
                          placeholder="İzmir"
                          className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                          Notlar (Opsiyonel)
                        </label>
                        <input
                          type="text"
                          value={newNotes}
                          onChange={(e) => setNewNotes(e.target.value)}
                          placeholder="Masa üstü stand"
                          className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {businesses.length === 0 ? (
                      <p className="text-xs text-[#6e6e73] dark:text-zinc-500 bg-[#f5f5f7] dark:bg-[#09090b] p-3 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                        Henüz kayıtlı işletme yok. &ldquo;Yeni İşletme Ekle&rdquo; sekmesini kullanın.
                      </p>
                    ) : (
                      <>
                        <select
                          value={selectedBusinessId}
                          onChange={(e) => setSelectedBusinessId(e.target.value)}
                          className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        >
                          {businesses.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.business_name} ({b.city || 'İzmir'})
                            </option>
                          ))}
                        </select>

                        {targetBusinessPreview && (
                          <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3 space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f] dark:text-zinc-200">
                              <Building2 className="w-3.5 h-3.5 text-[#10b981]" />
                              <span>{targetBusinessPreview.business_name}</span>
                            </div>
                            <p className="text-[11px] font-mono text-[#6e6e73] dark:text-zinc-400 break-all">
                              {targetBusinessPreview.google_review_url}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {!successProduct && (
          <div className="px-6 py-4 border-t border-black/[0.08] dark:border-zinc-800 bg-[#f5f5f7]/60 dark:bg-zinc-900/50 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 cursor-pointer disabled:opacity-40"
            >
              İptal
            </button>
            <button
              type="submit"
              form="activate-drawer-form"
              disabled={submitting || !selectedProductId}
              className="inline-flex items-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Aktive Ediliyor...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Kaydet ve Aktive Et</span>
                </>
              )}
            </button>
          </div>
        )}
      </aside>
    </div>
  )
})

export default ActivateDrawer
