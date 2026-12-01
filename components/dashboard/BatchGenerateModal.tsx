'use client'

import React, { useState, useEffect, useCallback } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ALL_CARD_TYPES, CardType, NfcType, ProductStatus } from '@/types/database'
import { CARD_TYPE_META } from '@/utils/cards'
import { CardTypeIcon } from './shared'
import { ToastType } from './ToastContainer'
import { PlusCircle, X, AlertCircle, Loader2, Layers } from 'lucide-react'

interface BatchGenerateModalProps {
  isOpen: boolean
  onClose: () => void
  supabase: SupabaseClient
  siteUrl: string
  onGenerated: (insertedCount: number) => void
  showToast: (message: string, type?: ToastType) => void
}

const CHUNK_SIZE = 100

const BatchGenerateModal = React.memo(function BatchGenerateModal({
  isOpen,
  onClose,
  supabase,
  siteUrl,
  onGenerated,
  showToast,
}: BatchGenerateModalProps) {
  const [startNum, setStartNum] = useState<number>(1)
  const [count, setCount] = useState<number>(100)
  const [cardType, setCardType] = useState<CardType>('google_review')
  const [nfcType, setNfcType] = useState<NfcType>('standard')
  const [loadingSuggestion, setLoadingSuggestion] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [progressPct, setProgressPct] = useState<number>(0)
  const [progressLabel, setProgressLabel] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  const suggestNextStart = useCallback(async () => {
    setLoadingSuggestion(true)
    try {
      const { data } = await supabase
        .from('products')
        .select('product_code')
        .order('product_code', { ascending: false })
        .limit(1)

      if (data && data.length > 0) {
        const parsed = parseInt(
          String(data[0].product_code).replace(/\D/g, ''),
          10
        )
        if (!isNaN(parsed) && parsed > 0) {
          setStartNum(parsed + 1)
        } else {
          setStartNum(1)
        }
      } else {
        setStartNum(1)
      }
    } finally {
      setLoadingSuggestion(false)
    }
  }, [supabase])

  useEffect(() => {
    if (isOpen) {
      setError(null)
      setCount(100)
      setCardType('google_review')
      setNfcType('standard')
      setProgressPct(0)
      setProgressLabel('')
      suggestNextStart()
    }
  }, [isOpen, suggestNextStart])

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

    const start = Math.max(1, Math.floor(startNum))
    const total = Math.min(2000, Math.max(1, Math.floor(count)))
    const end = start + total - 1

    setSubmitting(true)
    setProgressPct(5)
    setProgressLabel('Mevcut kod aralığı kontrol ediliyor...')

    try {
      const startPadded = String(start).padStart(4, '0')
      const endPadded = String(end).padStart(4, '0')

      const candidateCodes: string[] = []
      for (let i = 0; i < total; i++) {
        candidateCodes.push(String(start + i).padStart(4, '0'))
      }

      const existingSet = new Set<string>()
      for (let i = 0; i < candidateCodes.length; i += 500) {
        const slice = candidateCodes.slice(i, i + 500)
        const { data: existingRows, error: checkErr } = await supabase
          .from('products')
          .select('product_code')
          .in('product_code', slice)

        if (checkErr) {
          setError(`Mevcut kod kontrolü başarısız: ${checkErr.message}`)
          setSubmitting(false)
          return
        }
        if (existingRows) {
          for (const r of existingRows as { product_code: string }[]) {
            existingSet.add(r.product_code)
          }
        }
      }

      const rowsToInsert: {
        product_code: string
        display_code: string
        card_type: CardType
        card_payload: Record<string, never>
        nfc_type: NfcType
        status: ProductStatus
      }[] = []

      for (const code of candidateCodes) {
        if (!existingSet.has(code)) {
          rowsToInsert.push({
            product_code: code,
            display_code: `QR-${code}`,
            card_type: cardType,
            card_payload: {},
            nfc_type: nfcType,
            status: 'unassigned',
          })
        }
      }

      if (rowsToInsert.length === 0) {
        setError(
          `${startPadded} – ${endPadded} aralığındaki tüm ürün kodları zaten envanterde mevcut.`
        )
        setSubmitting(false)
        setProgressPct(0)
        return
      }

      const totalChunks = Math.ceil(rowsToInsert.length / CHUNK_SIZE)
      let insertedSoFar = 0

      for (let c = 0; c < totalChunks; c++) {
        const chunk = rowsToInsert.slice(c * CHUNK_SIZE, (c + 1) * CHUNK_SIZE)
        setProgressLabel(
          `Veritabanına yazılıyor: ${insertedSoFar + chunk.length} / ${rowsToInsert.length} (Parça ${c + 1}/${totalChunks})`
        )

        const { error: insertErr } = await supabase
          .from('products')
          .insert(chunk)

        if (insertErr) {
          setError(
            `Parça ${c + 1}/${totalChunks} eklenemedi (${insertedSoFar} kart eklendi): ${insertErr.message}`
          )
          if (insertedSoFar > 0) {
            onGenerated(insertedSoFar)
          }
          setSubmitting(false)
          return
        }

        insertedSoFar += chunk.length
        setProgressPct(Math.round((insertedSoFar / rowsToInsert.length) * 100))
      }

      const cardMeta = CARD_TYPE_META[cardType]
      showToast(
        `${insertedSoFar} yeni ${cardMeta.label} kartı envantere eklendi (${rowsToInsert[0].display_code} – ${rowsToInsert[rowsToInsert.length - 1].display_code}).`,
        'success'
      )
      onGenerated(insertedSoFar)
      onClose()
    } catch {
      setError('Parti üretilirken beklenmeyen bir hata oluştu.')
    } finally {
      setSubmitting(false)
    }
  }

  const previewStart = String(Math.max(1, startNum)).padStart(4, '0')
  const previewEnd = String(
    Math.max(1, startNum + Math.max(1, count) - 1)
  ).padStart(4, '0')
  const chunkCountPreview = Math.ceil(Math.max(1, count) / CHUNK_SIZE)

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-[#10b981] flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                Yeni Parti Üret
              </h2>
              <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400">
                Kart türü seçerek 100&apos;lü parçalarda güvenli toplu stok oluşturma
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1 rounded-lg cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-3 rounded-xl text-xs">
              <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Kart Türü Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#1d1d1f] dark:text-zinc-300">
              Kart Türü
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ALL_CARD_TYPES.map((ct) => {
                const meta = CARD_TYPE_META[ct]
                const isSelected = cardType === ct
                return (
                  <button
                    key={ct}
                    type="button"
                    disabled={submitting}
                    onClick={() => setCardType(ct)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/80 dark:bg-emerald-500/15 border-[#10b981] ring-1 ring-[#10b981]/30 text-[#1d1d1f] dark:text-[#fafafa]'
                        : 'bg-[#f5f5f7] dark:bg-[#09090b] border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                    >
                      <CardTypeIcon cardType={ct} className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-semibold truncate">
                      {meta.shortLabel}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="text-[11px] text-[#6e6e73] dark:text-zinc-500">
              {CARD_TYPE_META[cardType].description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                Başlangıç Numarası
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  required
                  disabled={submitting || loadingSuggestion}
                  value={startNum}
                  onChange={(e) =>
                    setStartNum(Math.max(1, parseInt(e.target.value, 10) || 1))
                  }
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                />
                {loadingSuggestion && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10b981] absolute right-3 top-1/2 -translate-y-1/2" />
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                Üretilecek Adet (Maks. 2000)
              </label>
              <input
                type="number"
                min={1}
                max={2000}
                required
                disabled={submitting}
                value={count}
                onChange={(e) =>
                  setCount(
                    Math.min(2000, Math.max(1, parseInt(e.target.value, 10) || 1))
                  )
                }
                className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {[25, 50, 100, 250, 500].map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={submitting}
                onClick={() => setCount(preset)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                  count === preset
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-[#10b981] text-[#059669] dark:text-emerald-300 font-semibold'
                    : 'bg-[#f5f5f7] dark:bg-[#09090b] border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                }`}
              >
                +{preset}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
              NFC Çip Tipi
            </label>
            <select
              value={nfcType}
              disabled={submitting}
              onChange={(e) => setNfcType(e.target.value as NfcType)}
              className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
            >
              <option value="standard">Standart NTAG213</option>
              <option value="anti_metal">Anti-Metal NTAG213</option>
            </select>
          </div>

          <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#6e6e73] dark:text-zinc-400">
              <span>Üretilecek Kod Aralığı:</span>
              <span className="font-mono font-semibold text-[#10b981]">
                QR-{previewStart} → QR-{previewEnd}
              </span>
            </div>
            <div className="flex justify-between text-[#6e6e73] dark:text-zinc-500 text-[11px]">
              <span>Seçilen Kart Türü:</span>
              <span className="font-semibold text-[#1d1d1f] dark:text-zinc-200">
                {CARD_TYPE_META[cardType].label}
              </span>
            </div>
            <div className="flex justify-between text-[#6e6e73] dark:text-zinc-500 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <Layers className="w-3 h-3" />
                Parça Planı:
              </span>
              <span className="font-mono">
                {chunkCountPreview} parça × {CHUNK_SIZE} satır
              </span>
            </div>
            <div className="flex justify-between text-[#6e6e73] dark:text-zinc-500 text-[11px]">
              <span>Yönlendirme Formatı:</span>
              <span className="font-mono">
                {siteUrl}/r/{previewStart}
              </span>
            </div>
          </div>

          {submitting && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#6e6e73] dark:text-zinc-400 truncate pr-2">
                  {progressLabel}
                </span>
                <span className="font-mono font-semibold text-[#10b981]">
                  %{progressPct}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/[0.06] dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-[#10b981] transition-all duration-200 rounded-full"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 hover:bg-[#e8e8ed] dark:hover:text-[#fafafa] cursor-pointer disabled:opacity-40"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={submitting || loadingSuggestion}
              className="inline-flex items-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Üretiliyor (%{progressPct})</span>
                </>
              ) : (
                <span>
                  {count} Adet {CARD_TYPE_META[cardType].shortLabel} Kartı Üret
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
})

export default BatchGenerateModal
