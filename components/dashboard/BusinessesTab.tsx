'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  ALL_CARD_TYPES,
  Business,
  BusinessDirectoryStat,
  CardTypeBreakdown,
  createEmptyCardTypeBreakdown,
} from '@/types/database'
import { CARD_TYPE_META, generateHexToken, getSafeCardType } from '@/utils/cards'
import { CardTypeIcon, normalizeUrl } from './shared'
import { ToastType } from './ToastContainer'
import {
  Building2,
  Search,
  X,
  Edit3,
  Check,
  Share2,
  Plus,
  MapPin,
  ExternalLink,
  Loader2,
  CreditCard,
  BarChart3,
  KeyRound,
  RefreshCw,
  Copy,
} from 'lucide-react'

interface BusinessesTabProps {
  supabase: SupabaseClient
  siteUrl: string
  businesses: Business[]
  loadingBusinesses: boolean
  refreshKey: number
  onBusinessUpdated: (updated: Business) => void
  onQuickAddCard: (businessId: string) => void
  showToast: (message: string, type?: ToastType) => void
}

function parseCardTypeCounts(raw: unknown): CardTypeBreakdown {
  const counts = createEmptyCardTypeBreakdown()
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    for (const ct of ALL_CARD_TYPES) {
      counts[ct] = Number(obj[ct]) || 0
    }
  }
  return counts
}

const BusinessesTab = React.memo(function BusinessesTab({
  supabase,
  siteUrl,
  businesses,
  loadingBusinesses,
  refreshKey,
  onBusinessUpdated,
  onQuickAddCard,
  showToast,
}: BusinessesTabProps) {
  const [searchInput, setSearchInput] = useState('')
  const [statsMap, setStatsMap] = useState<Record<string, BusinessDirectoryStat>>(
    {}
  )
  const [loadingStats, setLoadingStats] = useState(true)

  // Inline URL editor state (one business edited at a time)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftUrl, setDraftUrl] = useState('')
  const [draftName, setDraftName] = useState('')
  const [draftCity, setDraftCity] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [rotatingTokenId, setRotatingTokenId] = useState<string | null>(null)

  const loadBusinessStats = useCallback(async () => {
    setLoadingStats(true)
    try {
      // 1. Primary path: PostgreSQL RPC get_business_directory_stats()
      const rpcRes = await supabase.rpc('get_business_directory_stats')
      if (!rpcRes.error && Array.isArray(rpcRes.data)) {
        const next: Record<string, BusinessDirectoryStat> = {}
        let hasTypeCounts = false
        for (const row of rpcRes.data as {
          business_id: string
          card_count: number | string
          active_card_count: number | string
          total_scans: number | string
          qr_scans: number | string
          nfc_scans: number | string
          card_type_counts?: unknown
        }[]) {
          if (typeof row.card_type_counts !== 'undefined') {
            hasTypeCounts = true
          }
          next[row.business_id] = {
            business_id: row.business_id,
            card_count: Number(row.card_count) || 0,
            active_card_count: Number(row.active_card_count) || 0,
            total_scans: Number(row.total_scans) || 0,
            qr_scans: Number(row.qr_scans) || 0,
            nfc_scans: Number(row.nfc_scans) || 0,
            card_type_counts: parseCardTypeCounts(row.card_type_counts),
          }
        }

        // If running against v1 RPC without card_type_counts, enrich from products
        if (!hasTypeCounts) {
          const { data: prods } = await supabase
            .from('products')
            .select('business_id, card_type')
            .not('business_id', 'is', null)
            .limit(5000)

          if (prods) {
            for (const p of prods as { business_id: string | null; card_type?: string }[]) {
              if (!p.business_id || !next[p.business_id]) continue
              const ct = getSafeCardType(p.card_type)
              next[p.business_id].card_type_counts[ct] += 1
            }
          }
        }

        setStatsMap(next)
        return
      }

      // 2. Fallback if migration SQL hasn't been executed yet
      const [prodsRes, scansRes] = await Promise.all([
        supabase
          .from('products')
          .select('id, business_id, status, card_type')
          .not('business_id', 'is', null)
          .limit(5000),
        supabase
          .from('scan_events')
          .select('product_id, source')
          .limit(5000),
      ])

      const prodToBiz = new Map<string, string>()
      const next: Record<string, BusinessDirectoryStat> = {}

      if (prodsRes.data) {
        for (const p of prodsRes.data as {
          id: string
          business_id: string | null
          status: string
          card_type?: string
        }[]) {
          if (!p.business_id) continue
          prodToBiz.set(p.id, p.business_id)
          if (!next[p.business_id]) {
            next[p.business_id] = {
              business_id: p.business_id,
              card_count: 0,
              active_card_count: 0,
              total_scans: 0,
              qr_scans: 0,
              nfc_scans: 0,
              card_type_counts: createEmptyCardTypeBreakdown(),
            }
          }
          next[p.business_id].card_count += 1
          if (p.status === 'active') {
            next[p.business_id].active_card_count += 1
          }
          const ct = getSafeCardType(p.card_type)
          next[p.business_id].card_type_counts[ct] += 1
        }
      }

      if (scansRes.data) {
        for (const s of scansRes.data as {
          product_id: string
          source: string
        }[]) {
          const bId = prodToBiz.get(s.product_id)
          if (!bId || !next[bId]) continue
          next[bId].total_scans += 1
          if (s.source === 'qr') next[bId].qr_scans += 1
          if (s.source === 'nfc') next[bId].nfc_scans += 1
        }
      }

      setStatsMap(next)
    } finally {
      setLoadingStats(false)
    }
  }, [supabase])

  useEffect(() => {
    loadBusinessStats()
  }, [refreshKey, loadBusinessStats])

  const filteredBusinesses = useMemo(() => {
    const q = searchInput.trim().toLowerCase()
    if (!q) return businesses
    return businesses.filter(
      (b) =>
        b.business_name.toLowerCase().includes(q) ||
        (b.city || '').toLowerCase().includes(q) ||
        (b.google_review_url || '').toLowerCase().includes(q)
    )
  }, [businesses, searchInput])

  function startInlineEdit(biz: Business) {
    setEditingId(biz.id)
    setDraftName(biz.business_name)
    setDraftCity(biz.city || 'İzmir')
    setDraftUrl(biz.google_review_url || '')
  }

  function cancelInlineEdit() {
    setEditingId(null)
    setDraftName('')
    setDraftCity('')
    setDraftUrl('')
  }

  async function saveInlineEdit(biz: Business) {
    const cleanName = draftName.trim()
    const cleanUrl = draftUrl.trim()
    if (!cleanName) {
      showToast('İşletme adı zorunludur.', 'error')
      return
    }

    const normalized = cleanUrl ? normalizeUrl(cleanUrl) : ''
    const nextCity = draftCity.trim() || 'İzmir'

    const updatedRecord: Business = {
      ...biz,
      business_name: cleanName,
      google_review_url: normalized,
      city: nextCity,
    }

    setSavingId(biz.id)
    onBusinessUpdated(updatedRecord)
    setEditingId(null)

    try {
      const { error } = await supabase
        .from('businesses')
        .update({
          business_name: cleanName,
          google_review_url: normalized,
          city: nextCity,
        })
        .eq('id', biz.id)

      if (error) {
        onBusinessUpdated(biz)
        showToast(`Güncelleme başarısız: ${error.message}`, 'error')
        return
      }

      // Also sync linked google_review products that follow the business link
      if (normalized) {
        await supabase
          .from('products')
          .update({ target_url: normalized })
          .eq('business_id', biz.id)
          .eq('card_type', 'google_review')
      }

      showToast(
        `${cleanName} güncellendi — bağlı Google Yorum kartları anında yeni linke yönleniyor.`,
        'success'
      )
    } finally {
      setSavingId(null)
    }
  }

  async function handleCopyPortalLink(biz: Business) {
    if (!biz.access_token) {
      showToast(
        'Bu işletmenin erişim tokenı bulunamadı. "Yeni Token Üret" ile oluşturabilirsiniz.',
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
  }

  async function handleRegenerateToken(biz: Business) {
    const newToken = generateHexToken(8)
    setRotatingTokenId(biz.id)

    try {
      const { error } = await supabase
        .from('businesses')
        .update({ access_token: newToken })
        .eq('id', biz.id)

      if (error) {
        showToast(`Token yenilenemedi: ${error.message}`, 'error')
        return
      }

      const updated: Business = { ...biz, access_token: newToken }
      onBusinessUpdated(updated)

      const portalUrl = `${siteUrl}/b/${newToken}`
      try {
        await navigator.clipboard.writeText(portalUrl)
        showToast(
          `${biz.business_name} için yeni token üretildi ve panel linki kopyalandı.`,
          'success'
        )
      } catch {
        showToast(`${biz.business_name} için yeni token üretildi.`, 'success')
      }
    } finally {
      setRotatingTokenId(null)
    }
  }

  async function handleCopyReport(biz: Business) {
    const stat = statsMap[biz.id] || {
      card_count: 0,
      active_card_count: 0,
      total_scans: 0,
      qr_scans: 0,
      nfc_scans: 0,
      card_type_counts: createEmptyCardTypeBreakdown(),
    }

    const typeSummary = ALL_CARD_TYPES.filter(
      (ct) => (stat.card_type_counts[ct] || 0) > 0
    )
      .map((ct) => `${CARD_TYPE_META[ct].shortLabel}: ${stat.card_type_counts[ct]}`)
      .join(' · ')

    const lines = [
      `*NFCPATCH Performans Raporu — ${biz.business_name}*`,
      `📍 Şehir: ${biz.city || 'İzmir'}`,
      `💳 Kart Sayısı: ${stat.active_card_count} Aktif / ${stat.card_count} Toplam${
        typeSummary ? ` (${typeSummary})` : ''
      }`,
      `📊 Toplam Okutma: ${stat.total_scans} (QR: ${stat.qr_scans} | NFC: ${stat.nfc_scans})`,
    ]

    if (biz.google_review_url) {
      lines.push(`🔗 Google Yorum Linki: ${biz.google_review_url}`)
    }
    if (biz.access_token) {
      lines.push(`📱 Canlı Müşteri Paneliniz: ${siteUrl}/b/${biz.access_token}`)
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      showToast(`${biz.business_name} WhatsApp raporu kopyalandı.`, 'success')
    } catch {
      showToast('Rapor kopyalanamadı.', 'error')
    }
  }

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-[#6e6e73] dark:text-zinc-400">
          <span className="font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
            {filteredBusinesses.length}
          </span>{' '}
          işletme listeleniyor — kart türleri, canlı okutma ve müşteri paneli erişimleri tek ekranda.
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#6e6e73] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="İşletme adı, şehir veya link ara..."
            className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl pl-10 pr-8 py-2 text-xs sm:text-sm text-[#1d1d1f] dark:text-[#fafafa] placeholder:text-[#6e6e73] dark:placeholder:text-zinc-500"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6e6e73] dark:text-zinc-500 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Skeleton Loading */}
      {loadingBusinesses ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 h-60 animate-pulse"
            />
          ))}
        </div>
      ) : filteredBusinesses.length === 0 ? (
        <div className="py-14 text-center space-y-2 border border-dashed border-black/[0.12] dark:border-zinc-800 rounded-xl bg-[#f5f5f7]/60 dark:bg-[#09090b]/50">
          <Building2 className="w-8 h-8 text-[#6e6e73] dark:text-zinc-600 mx-auto" />
          <p className="text-sm font-medium text-[#1d1d1f] dark:text-zinc-300">
            {searchInput
              ? 'Aramayla eşleşen işletme bulunamadı'
              : 'Henüz kayıtlı işletme bulunmuyor'}
          </p>
          <p className="text-xs text-[#6e6e73] dark:text-zinc-500">
            &ldquo;Hızlı Aktivasyon&rdquo; ile bir kartı aktive ederek ilk işletmenizi ekleyebilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBusinesses.map((biz) => {
            const stat = statsMap[biz.id]
            const isEditing = editingId === biz.id
            const isSaving = savingId === biz.id
            const isRotating = rotatingTokenId === biz.id

            const activeTypeEntries = ALL_CARD_TYPES.filter(
              (ct) => (stat?.card_type_counts?.[ct] ?? 0) > 0
            )

            return (
              <div
                key={biz.id}
                className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:border-black/[0.15] dark:hover:border-zinc-700 hover:shadow-sm"
              >
                <div className="space-y-3">
                  {/* Top Row: Name, City, KPI Pills */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            placeholder="İşletme Adı"
                            className="sm:col-span-2 bg-white dark:bg-[#18181b] border border-black/[0.12] dark:border-zinc-700 focus:border-[#10b981] focus:outline-none rounded-lg px-2.5 py-1.5 text-sm font-semibold text-[#1d1d1f] dark:text-[#fafafa]"
                          />
                          <input
                            type="text"
                            value={draftCity}
                            onChange={(e) => setDraftCity(e.target.value)}
                            placeholder="Şehir"
                            className="bg-white dark:bg-[#18181b] border border-black/[0.12] dark:border-zinc-700 focus:border-[#10b981] focus:outline-none rounded-lg px-2.5 py-1.5 text-xs text-[#1d1d1f] dark:text-[#fafafa]"
                          />
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-[#10b981] shrink-0" />
                            <h3 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa] truncate">
                              {biz.business_name}
                            </h3>
                          </div>
                          <p className="text-xs text-[#6e6e73] dark:text-zinc-400 mt-0.5 inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            <span>{biz.city || 'İzmir'}</span>
                          </p>
                        </>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1.5 text-xs font-mono shrink-0">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 font-semibold">
                          <CreditCard className="w-3 h-3" />
                          {loadingStats
                            ? '…'
                            : `${stat?.active_card_count ?? 0}/${stat?.card_count ?? 0}`}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 font-semibold">
                          <BarChart3 className="w-3 h-3 text-[#10b981]" />
                          {loadingStats
                            ? '…'
                            : (stat?.total_scans ?? 0).toLocaleString('tr-TR')}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Assigned Cards Grouped by Card Type */}
                  {!isEditing && activeTypeEntries.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeTypeEntries.map((ct) => {
                        const meta = CARD_TYPE_META[ct]
                        const count = stat?.card_type_counts?.[ct] ?? 0
                        return (
                          <span
                            key={ct}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${meta.badgeClass}`}
                          >
                            <CardTypeIcon cardType={ct} className="w-3 h-3" />
                            <span>{meta.shortLabel}:</span>
                            <span className="font-mono">{count}</span>
                          </span>
                        )
                      })}
                    </div>
                  )}

                  {/* Inline Google Review URL Box */}
                  <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#6e6e73] dark:text-zinc-400">
                      <span className="font-medium">Varsayılan Google Yorum Linki</span>
                      <span className="font-mono">
                        QR: {stat?.qr_scans ?? 0} • NFC: {stat?.nfc_scans ?? 0}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={draftUrl}
                          onChange={(e) => setDraftUrl(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              saveInlineEdit(biz)
                            } else if (e.key === 'Escape') {
                              cancelInlineEdit()
                            }
                          }}
                          autoFocus
                          placeholder="https://g.page/r/.../review"
                          className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-[#10b981] focus:outline-none rounded-lg px-3 py-2 text-xs font-mono text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={cancelInlineEdit}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-300 cursor-pointer"
                          >
                            İptal
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => saveInlineEdit(biz)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isSaving ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>Tüm Kartları Güncelle</span>
                          </button>
                        </div>
                      </div>
                    ) : biz.google_review_url ? (
                      <div className="flex items-start justify-between gap-2">
                        <a
                          href={biz.google_review_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-mono text-[#10b981] hover:underline break-all flex-1"
                        >
                          {biz.google_review_url}
                        </a>
                        <a
                          href={biz.google_review_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Linki Yeni Sekmede Aç"
                          className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#10b981] p-1 shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ) : (
                      <p className="text-xs text-[#6e6e73] dark:text-zinc-500 italic">
                        Google Yorum linki tanımlanmadı
                      </p>
                    )}
                  </div>

                  {/* Customer Portal Access Token Box */}
                  {!isEditing && (
                    <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-medium text-[#6e6e73] dark:text-zinc-400 inline-flex items-center gap-1">
                          <KeyRound className="w-3 h-3 text-[#10b981]" />
                          <span>Müşteri Paneli (/b/token)</span>
                        </span>
                        {biz.access_token && (
                          <a
                            href={`/b/${biz.access_token}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#10b981] hover:underline"
                          >
                            <span>Önizle</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyPortalLink(biz)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Copy className="w-3 h-3 text-[#10b981]" />
                          <span>Müşteri Paneli Linkini Kopyala</span>
                        </button>

                        <button
                          type="button"
                          disabled={isRotating}
                          onClick={() => handleRegenerateToken(biz)}
                          title="Mevcut müşteri paneli tokenını yenile"
                          className="inline-flex items-center justify-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-amber-50 dark:hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300 hover:border-amber-200 dark:hover:border-amber-500/25 text-[#6e6e73] dark:text-zinc-400 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`w-3 h-3 ${isRotating ? 'animate-spin' : ''}`}
                          />
                          <span>Yeni Token Üret</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Row */}
                {!isEditing && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onQuickAddCard(biz.id)}
                      className="inline-flex items-center justify-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Yeni Kart Ekle</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => startInlineEdit(biz)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#10b981]" />
                      <span>Linki Düzenle</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyReport(biz)}
                      title="WhatsApp Rapor Özeti Kopyala"
                      className="inline-flex items-center justify-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#10b981]" />
                      <span className="hidden sm:inline">Rapor</span>
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
})

export default BusinessesTab
