'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { ALL_CARD_TYPES, CARD_TYPE_META } from '@shared/constants'
import {
  Business,
  BusinessDirectoryStat,
  createEmptyCardTypeBreakdown,
} from '@shared/types'
import { normalizeUrl } from '@shared/validators'
import { apiClient } from '@frontend/services/api-client'
import { copyTextSafe } from '@frontend/utils/clipboard'
import { CardTypeIcon } from '@frontend/components/ui/badges'
import type { ToastType } from '@frontend/components/ui/ToastContainer'
import {
  Badge,
  EmptyState,
  InitialAvatar,
  Skeleton,
} from '@frontend/components/ui/primitives'
import {
  Building2,
  Search,
  X,
  Edit3,
  Check,
  MessageCircle,
  Plus,
  MapPin,
  ExternalLink,
  Loader2,
  CreditCard,
  BarChart3,
  KeyRound,
  RefreshCw,
  QrCode,
  Wifi,
  LayoutGrid,
  List,
} from 'lucide-react'

interface BusinessesTabProps {
  siteUrl: string
  businesses: Business[]
  loadingBusinesses: boolean
  refreshKey: number
  onBusinessUpdated: (updated: Business) => void
  onQuickAddCard: (businessId: string) => void
  showToast: (message: string, type?: ToastType) => void
}

type BusinessViewMode = 'cards' | 'table'

const BusinessesTab = React.memo(function BusinessesTab({
  siteUrl,
  businesses,
  loadingBusinesses,
  refreshKey,
  onBusinessUpdated,
  onQuickAddCard,
  showToast,
}: BusinessesTabProps) {
  const [searchInput, setSearchInput] = useState('')
  const [viewMode, setViewMode] = useState<BusinessViewMode>('cards')
  const [statsMap, setStatsMap] = useState<
    Record<string, BusinessDirectoryStat>
  >({})
  const [loadingStats, setLoadingStats] = useState(true)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftUrl, setDraftUrl] = useState('')
  const [draftName, setDraftName] = useState('')
  const [draftCity, setDraftCity] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [rotatingTokenId, setRotatingTokenId] = useState<string | null>(null)

  const loadBusinessStats = useCallback(async () => {
    setLoadingStats(true)
    try {
      const res = await apiClient.businesses.list(true)
      setStatsMap(res.statsMap || {})
    } catch {
      // keep previous stats on transient error
    } finally {
      setLoadingStats(false)
    }
  }, [])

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

    const optimisticRecord: Business = {
      ...biz,
      business_name: cleanName,
      google_review_url: normalized,
      city: nextCity,
    }

    setSavingId(biz.id)
    onBusinessUpdated(optimisticRecord)
    setEditingId(null)

    try {
      const updated = await apiClient.businesses.update(biz.id, {
        business_name: cleanName,
        google_review_url: normalized,
        city: nextCity,
      })

      onBusinessUpdated(updated)
      showToast(
        `${cleanName} güncellendi — bağlı Google Yorum kartları senkronize edildi.`,
        'success'
      )
    } catch (err) {
      onBusinessUpdated(biz)
      showToast(
        `Güncelleme başarısız: ${err instanceof Error ? err.message : 'Hata'}`,
        'error'
      )
    } finally {
      setSavingId(null)
    }
  }

  async function handleRegenerateToken(biz: Business) {
    setRotatingTokenId(biz.id)
    try {
      const updated = await apiClient.businesses.update(biz.id, {
        regenerate_token: true,
      })

      onBusinessUpdated(updated)

      if (updated.access_token) {
        const portalUrl = `${siteUrl}/b/${updated.access_token}`
        const copied = await copyTextSafe(portalUrl)
        if (copied) {
          showToast(
            `${biz.business_name} için yeni panel linki üretildi ve kopyalandı.`,
            'success'
          )
          return
        }
      }
      showToast(`${biz.business_name} için yeni token üretildi.`, 'success')
    } catch (err) {
      showToast(
        `Token yenilenemedi: ${err instanceof Error ? err.message : 'Hata'}`,
        'error'
      )
    } finally {
      setRotatingTokenId(null)
    }
  }

  async function handleCopyPortalLink(biz: Business) {
    if (!biz.access_token) {
      await handleRegenerateToken(biz)
      return
    }
    const portalUrl = `${siteUrl}/b/${biz.access_token}`
    const ok = await copyTextSafe(portalUrl)
    if (ok) {
      showToast(`Müşteri paneli linki kopyalandı: ${portalUrl}`, 'success')
    } else {
      showToast('Panel linki kopyalanamadı.', 'error')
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
      .map(
        (ct) => `${CARD_TYPE_META[ct].shortLabel}: ${stat.card_type_counts[ct]}`
      )
      .join(' · ')

    const lines = [
      `*NFCPATCH Performans Raporu — ${biz.business_name}*`,
      `Şehir: ${biz.city || 'İzmir'}`,
      `Kartlar: ${stat.active_card_count} Aktif / ${stat.card_count} Toplam${
        typeSummary ? ` (${typeSummary})` : ''
      }`,
      `Toplam Okutma: ${stat.total_scans} (QR: ${stat.qr_scans} | NFC: ${stat.nfc_scans})`,
    ]

    if (biz.google_review_url) {
      lines.push(`Google Yorum Linki: ${biz.google_review_url}`)
    }
    if (biz.access_token) {
      lines.push(`Canlı Müşteri Paneliniz: ${siteUrl}/b/${biz.access_token}`)
    }

    const ok = await copyTextSafe(lines.join('\n'))
    if (ok) {
      showToast(
        `${biz.business_name} WhatsApp raporu panoya kopyalandı.`,
        'success'
      )
    } else {
      showToast('Rapor kopyalanamadı.', 'error')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex items-center bg-black/[0.04] dark:bg-[#09090b] p-0.5 rounded-xl border border-black/[0.08] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-[#18181b] text-[#111114] dark:text-[#fafafa] font-semibold shadow-2xs'
                  : 'text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Kart</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-[#18181b] text-[#111114] dark:text-[#fafafa] font-semibold shadow-2xs'
                  : 'text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-zinc-200'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Tablo</span>
            </button>
          </div>

          <p className="text-xs text-[#5c5e66] dark:text-zinc-400">
            <span className="font-mono font-semibold text-[#111114] dark:text-[#fafafa] tabular-nums">
              {filteredBusinesses.length}
            </span>{' '}
            işletme kayıtlı
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#5c5e66] dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="İşletme adı, şehir veya link ara..."
            className="w-full bg-black/[0.03] dark:bg-[#09090b] border border-black/[0.09] dark:border-white/[0.09] focus:border-[#10b981] focus:outline-none rounded-xl pl-9 pr-8 py-2 text-xs sm:text-[13px] text-[#111114] dark:text-[#fafafa] placeholder:text-[#5c5e66] dark:placeholder:text-zinc-500"
          />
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

      {loadingBusinesses ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : filteredBusinesses.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-5 h-5" />}
          title={
            searchInput
              ? 'Aramayla eşleşen işletme bulunamadı'
              : 'Henüz kayıtlı işletme bulunmuyor'
          }
          description={
            searchInput
              ? 'Farklı bir işletme adı veya şehir ile tekrar deneyin.'
              : '"Hızlı Aktivasyon" ile bir kartı aktive ederek ilk işletmenizi oluşturabilirsiniz.'
          }
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBusinesses.map((biz) => {
            const stat = statsMap[biz.id]
            const isEditing = editingId === biz.id
            const isSaving = savingId === biz.id
            const isRotating = rotatingTokenId === biz.id
            const hasActiveCards = (stat?.active_card_count ?? 0) > 0

            const activeTypeEntries = ALL_CARD_TYPES.filter(
              (ct) => (stat?.card_type_counts?.[ct] ?? 0) > 0
            )

            return (
              <div
                key={biz.id}
                className="bg-black/[0.02] dark:bg-[#0c0c0f] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors hover:border-black/[0.16] dark:hover:border-white/[0.15]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            placeholder="İşletme Adı"
                            className="sm:col-span-2 bg-white dark:bg-[#18181b] border border-black/[0.12] dark:border-white/[0.12] focus:border-[#10b981] focus:outline-none rounded-lg px-2.5 py-1.5 text-sm font-semibold text-[#111114] dark:text-[#fafafa]"
                          />
                          <input
                            type="text"
                            value={draftCity}
                            onChange={(e) => setDraftCity(e.target.value)}
                            placeholder="Şehir"
                            className="bg-white dark:bg-[#18181b] border border-black/[0.12] dark:border-white/[0.12] focus:border-[#10b981] focus:outline-none rounded-lg px-2.5 py-1.5 text-xs text-[#111114] dark:text-[#fafafa]"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 min-w-0">
                          <InitialAvatar name={biz.business_name} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm sm:text-[15px] font-semibold text-[#111114] dark:text-[#fafafa] truncate">
                                {biz.business_name}
                              </h3>
                              <Badge
                                tone={hasActiveCards ? 'success' : 'neutral'}
                                dot
                                pulse={hasActiveCards}
                              >
                                {loadingStats
                                  ? '…'
                                  : hasActiveCards
                                    ? 'Aktif'
                                    : 'Pasif'}
                              </Badge>
                            </div>
                            <p className="text-xs text-[#5c5e66] dark:text-zinc-400 inline-flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3" />
                              <span>{biz.city || 'İzmir'}</span>
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1.5 shrink-0 font-mono text-xs tabular-nums">
                        <span
                          title="Aktif / Toplam Kart"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-semibold"
                        >
                          <CreditCard className="w-3 h-3" />
                          {loadingStats
                            ? '…'
                            : `${stat?.active_card_count ?? 0}/${stat?.card_count ?? 0}`}
                        </span>
                        <span
                          title={`Toplam Okutma — QR: ${stat?.qr_scans ?? 0} | NFC: ${stat?.nfc_scans ?? 0}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#18181b] text-[#111114] dark:text-zinc-200 border border-black/[0.08] dark:border-white/[0.08] font-semibold"
                        >
                          <BarChart3 className="w-3 h-3 text-emerald-500" />
                          {loadingStats
                            ? '…'
                            : (stat?.total_scans ?? 0).toLocaleString('tr-TR')}
                        </span>
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeTypeEntries.length > 0 ? (
                          activeTypeEntries.map((ct) => {
                            const meta = CARD_TYPE_META[ct]
                            const count = stat?.card_type_counts?.[ct] ?? 0
                            return (
                              <span
                                key={ct}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${meta.badgeClass}`}
                              >
                                <CardTypeIcon
                                  cardType={ct}
                                  className="w-3 h-3 shrink-0"
                                />
                                <span>{meta.shortLabel}</span>
                                <span className="font-mono font-semibold tabular-nums">
                                  {count}
                                </span>
                              </span>
                            )
                          })
                        ) : (
                          <span className="text-xs text-[#5c5e66] dark:text-zinc-500 italic">
                            Henüz kart atanmadı
                          </span>
                        )}
                      </div>

                      <div className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#5c5e66] dark:text-zinc-400 shrink-0">
                        <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                          <QrCode className="w-3 h-3" />
                          {stat?.qr_scans ?? 0}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                          <Wifi className="w-3 h-3" />
                          {stat?.nfc_scans ?? 0}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] rounded-xl px-3 py-2.5">
                    {isEditing ? (
                      <div className="space-y-2.5">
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
                          className="w-full bg-black/[0.03] dark:bg-[#09090b] border border-[#10b981] focus:outline-none rounded-lg px-2.5 py-2 text-xs font-mono text-[#111114] dark:text-[#fafafa]"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={cancelInlineEdit}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-black/[0.04] dark:bg-[#18181b] border border-black/[0.08] dark:border-white/[0.08] text-[#5c5e66] dark:text-zinc-300 cursor-pointer"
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
                            <span>Kaydet</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          {biz.google_review_url ? (
                            <a
                              href={biz.google_review_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={biz.google_review_url}
                              className="block text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline truncate"
                            >
                              {biz.google_review_url}
                            </a>
                          ) : (
                            <span className="text-xs text-[#5c5e66] dark:text-zinc-500 italic">
                              Google Yorum linki tanımlanmadı
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startInlineEdit(biz)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-[#111114] dark:text-zinc-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Düzenle</span>
                          </button>
                          {biz.access_token && (
                            <a
                              href={`/b/${biz.access_token}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Müşteri Panelini Aç"
                              className="p-1.5 rounded-lg text-[#5c5e66] dark:text-zinc-400 hover:text-emerald-500 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {!isEditing && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopyPortalLink(biz)}
                      disabled={isRotating}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-black/[0.04] dark:hover:bg-white/[0.07] text-[#111114] dark:text-[#fafafa] border border-black/[0.09] dark:border-white/[0.09] font-medium py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>Müşteri Paneli (/b/token)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyReport(biz)}
                      className="inline-flex items-center justify-center gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 font-medium py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>WhatsApp Raporu</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onQuickAddCard(biz.id)}
                      className="inline-flex items-center justify-center gap-1 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      <span>Kart</span>
                    </button>

                    <button
                      type="button"
                      disabled={isRotating}
                      onClick={() => handleRegenerateToken(biz)}
                      title="Müşteri Paneli Tokenını Yenile"
                      aria-label="Tokenı Yenile"
                      className="p-2 rounded-xl bg-white dark:bg-[#18181b] hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 text-[#5c5e66] dark:text-zinc-400 border border-black/[0.09] dark:border-white/[0.09] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isRotating ? 'animate-spin' : ''}`}
                      />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="border border-black/[0.08] dark:border-white/[0.08] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-black/[0.025] dark:bg-[#0c0c0f] border-b border-black/[0.07] dark:border-white/[0.07] text-[11px] font-semibold uppercase tracking-wider text-[#5c5e66] dark:text-zinc-400">
                <th className="py-3 px-3.5">İşletme</th>
                <th className="py-3 px-3">Durum</th>
                <th className="py-3 px-3">Kartlar</th>
                <th className="py-3 px-3">Okutma</th>
                <th className="py-3 px-3.5 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.06] text-[13px]">
              {filteredBusinesses.map((biz) => {
                const stat = statsMap[biz.id]
                const isEditing = editingId === biz.id
                const isSaving = savingId === biz.id
                const hasActiveCards = (stat?.active_card_count ?? 0) > 0

                return (
                  <tr
                    key={biz.id}
                    className="hover:bg-black/[0.02] dark:hover:bg-white/[0.025] transition-colors"
                  >
                    <td className="py-3.5 px-3.5 max-w-xs">
                      {isEditing ? (
                        <div className="space-y-1.5">
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={draftName}
                              onChange={(e) => setDraftName(e.target.value)}
                              className="flex-1 bg-white dark:bg-[#18181b] border border-[#10b981] rounded-lg px-2 py-1 text-xs font-semibold text-[#111114] dark:text-[#fafafa]"
                            />
                            <input
                              type="text"
                              value={draftCity}
                              onChange={(e) => setDraftCity(e.target.value)}
                              className="w-24 bg-white dark:bg-[#18181b] border border-black/[0.12] dark:border-white/[0.12] rounded-lg px-2 py-1 text-xs text-[#111114] dark:text-[#fafafa]"
                            />
                          </div>
                          <input
                            type="text"
                            value={draftUrl}
                            onChange={(e) => setDraftUrl(e.target.value)}
                            placeholder="https://g.page/r/.../review"
                            className="w-full bg-white dark:bg-[#18181b] border border-black/[0.12] dark:border-white/[0.12] rounded-lg px-2 py-1 text-xs font-mono text-[#111114] dark:text-[#fafafa]"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 min-w-0">
                          <InitialAvatar name={biz.business_name} size="sm" />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#111114] dark:text-[#fafafa] truncate">
                              {biz.business_name}
                            </p>
                            <p className="text-xs text-[#5c5e66] dark:text-zinc-500 truncate">
                              {biz.city || 'İzmir'}
                              {biz.google_review_url
                                ? ` · ${biz.google_review_url}`
                                : ''}
                            </p>
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <Badge
                        tone={hasActiveCards ? 'success' : 'neutral'}
                        dot
                        pulse={hasActiveCards}
                      >
                        {loadingStats
                          ? '…'
                          : hasActiveCards
                            ? 'Aktif'
                            : 'Pasif'}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap font-mono text-xs tabular-nums text-[#111114] dark:text-zinc-200">
                      {loadingStats
                        ? '…'
                        : `${stat?.active_card_count ?? 0} / ${stat?.card_count ?? 0} kart`}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap font-mono text-xs tabular-nums">
                      <span className="font-semibold text-[#111114] dark:text-[#fafafa]">
                        {loadingStats
                          ? '…'
                          : (stat?.total_scans ?? 0).toLocaleString('tr-TR')}
                      </span>
                      <span className="text-[#5c5e66] dark:text-zinc-500 ml-1.5 text-[11px]">
                        (QR {stat?.qr_scans ?? 0} · NFC {stat?.nfc_scans ?? 0})
                      </span>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap text-right">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={cancelInlineEdit}
                            className="px-2.5 py-1.5 rounded-lg text-xs border border-black/[0.09] dark:border-white/[0.09] text-[#5c5e66] dark:text-zinc-300 cursor-pointer"
                          >
                            İptal
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => saveInlineEdit(biz)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#10b981] text-white dark:text-zinc-950 cursor-pointer"
                          >
                            Kaydet
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyPortalLink(biz)}
                            title="Müşteri Paneli Linkini Kopyala"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#18181b] border border-black/[0.09] dark:border-white/[0.09] text-[#111114] dark:text-zinc-200 hover:border-emerald-500/40 cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Panel</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyReport(biz)}
                            title="WhatsApp Raporunu Kopyala"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Rapor</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => startInlineEdit(biz)}
                            title="Düzenle"
                            className="p-1.5 rounded-lg bg-white dark:bg-[#18181b] border border-black/[0.09] dark:border-white/[0.09] text-[#5c5e66] dark:text-zinc-300 hover:text-emerald-500 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onQuickAddCard(biz.id)}
                            title="Yeni Kart Ekle"
                            className="p-1.5 rounded-lg bg-[#10b981] text-white dark:text-zinc-950 hover:bg-[#059669] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
})

export default BusinessesTab
