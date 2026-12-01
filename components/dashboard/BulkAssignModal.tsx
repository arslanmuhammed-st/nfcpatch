'use client'

import React, { useState, useEffect } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Business } from '@/types/database'
import { normalizeUrl } from './shared'
import { ToastType } from './ToastContainer'
import { Building2, X, AlertCircle, Loader2 } from 'lucide-react'

interface BulkAssignModalProps {
  isOpen: boolean
  onClose: () => void
  supabase: SupabaseClient
  selectedIds: string[]
  businesses: Business[]
  onAssigned: (createdBusiness?: Business) => void
  showToast: (message: string, type?: ToastType) => void
}

const BulkAssignModal = React.memo(function BulkAssignModal({
  isOpen,
  onClose,
  supabase,
  selectedIds,
  businesses,
  onAssigned,
  showToast,
}: BulkAssignModalProps) {
  const [mode, setMode] = useState<'existing' | 'new'>('existing')
  const [businessId, setBusinessId] = useState('')
  const [newName, setNewName] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [newCity, setNewCity] = useState('İzmir')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setError(null)
      setMode(businesses.length > 0 ? 'existing' : 'new')
      setBusinessId(businesses[0]?.id || '')
      setNewName('')
      setNewUrl('')
      setNewCity('İzmir')
    }
  }, [isOpen, businesses])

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
    if (selectedIds.length === 0) return

    setSubmitting(true)
    try {
      let targetBusinessId = businessId
      let createdBizRecord: Business | undefined

      if (mode === 'new') {
        const cleanName = newName.trim()
        const cleanUrl = newUrl.trim()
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
          })
          .select('*')
          .single()

        if (bizErr || !createdBiz) {
          setError(`İşletme oluşturulamadı: ${bizErr?.message || 'Hata'}`)
          setSubmitting(false)
          return
        }
        targetBusinessId = createdBiz.id
        createdBizRecord = createdBiz as Business
      } else if (!targetBusinessId) {
        setError('Lütfen bir işletme seçin.')
        setSubmitting(false)
        return
      }

      const { error: updateErr } = await supabase
        .from('products')
        .update({
          business_id: targetBusinessId,
          status: 'active',
          activated_at: new Date().toISOString(),
        })
        .in('id', selectedIds)

      if (updateErr) {
        setError(`Kartlar atanamadı: ${updateErr.message}`)
        setSubmitting(false)
        return
      }

      showToast(
        `${selectedIds.length} kart işletmeye atandı ve aktifleştirildi.`,
        'success'
      )
      onAssigned(createdBizRecord)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#10b981]" />
            <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
              Toplu İşletmeye Ata ({selectedIds.length} Kart)
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-3 rounded-xl text-xs">
              <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 bg-[#f5f5f7] dark:bg-[#09090b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setMode('existing')}
              className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'existing'
                  ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800'
                  : 'text-[#6e6e73] dark:text-zinc-400'
              }`}
            >
              Mevcut İşletme ({businesses.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('new')}
              className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'new'
                  ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800'
                  : 'text-[#6e6e73] dark:text-zinc-400'
              }`}
            >
              + Yeni İşletme
            </button>
          </div>

          {mode === 'existing' ? (
            <div>
              <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                İşletme Seçin
              </label>
              <select
                value={businessId}
                onChange={(e) => setBusinessId(e.target.value)}
                className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.business_name} ({b.city || 'İzmir'})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  İşletme Adı *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Örn: Bostanlı Kahve"
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  Google Yorum Linki *
                </label>
                <input
                  type="text"
                  required
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://g.page/r/.../review"
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  Şehir
                </label>
                <input
                  type="text"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Atanıyor...</span>
                </>
              ) : (
                <span>{selectedIds.length} Kartı Ata &amp; Aktifleştir</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
})

export default BulkAssignModal
