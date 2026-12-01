'use client'

import React, { useState, useEffect } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Business, NfcType, Product, getProductBusiness } from '@/types/database'
import { normalizeUrl } from './shared'
import { ToastType } from './ToastContainer'
import { Edit3, X, ShieldBan, Loader2 } from 'lucide-react'

interface EditProductModalProps {
  product: Product | null
  onClose: () => void
  supabase: SupabaseClient
  onSaved: (updatedBiz?: Business) => void
  showToast: (message: string, type?: ToastType) => void
}

const EditProductModal = React.memo(function EditProductModal({
  product,
  onClose,
  supabase,
  onSaved,
  showToast,
}: EditProductModalProps) {
  const [businessName, setBusinessName] = useState('')
  const [googleUrl, setGoogleUrl] = useState('')
  const [city, setCity] = useState('İzmir')
  const [notes, setNotes] = useState('')
  const [nfcType, setNfcType] = useState<NfcType>('standard')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (product) {
      const biz = getProductBusiness(product)
      setBusinessName(biz?.business_name || '')
      setGoogleUrl(biz?.google_review_url || '')
      setCity(biz?.city || 'İzmir')
      setNotes(biz?.notes || '')
      setNfcType(product.nfc_type)
      setError(null)
    }
  }, [product])

  useEffect(() => {
    if (!product) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [product, submitting, onClose])

  if (!product) return null

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!product) return
    setError(null)

    const cleanName = businessName.trim()
    const cleanUrl = googleUrl.trim()
    if (!cleanName || !cleanUrl) {
      setError('İşletme adı ve Google Yorum linki boş bırakılamaz.')
      return
    }

    const normalizedUrl = normalizeUrl(cleanUrl)

    setSubmitting(true)
    try {
      let businessId = product.business_id
      let savedBiz: Business | undefined

      if (businessId) {
        const { data: updatedBiz, error: bizUpdateErr } = await supabase
          .from('businesses')
          .update({
            business_name: cleanName,
            google_review_url: normalizedUrl,
            city: city.trim() || 'İzmir',
            notes: notes.trim() || null,
          })
          .eq('id', businessId)
          .select('*')
          .single()

        if (bizUpdateErr) {
          setError(`İşletme güncellenemedi: ${bizUpdateErr.message}`)
          setSubmitting(false)
          return
        }
        if (updatedBiz) savedBiz = updatedBiz as Business
      } else {
        const { data: createdBiz, error: bizCreateErr } = await supabase
          .from('businesses')
          .insert({
            business_name: cleanName,
            google_review_url: normalizedUrl,
            city: city.trim() || 'İzmir',
            notes: notes.trim() || null,
          })
          .select('*')
          .single()

        if (bizCreateErr || !createdBiz) {
          setError(`İşletme oluşturulamadı: ${bizCreateErr?.message || 'Hata'}`)
          setSubmitting(false)
          return
        }
        businessId = createdBiz.id
        savedBiz = createdBiz as Business
      }

      const { error: prodUpdateErr } = await supabase
        .from('products')
        .update({
          business_id: businessId,
          nfc_type: nfcType,
          status: product.status === 'unassigned' ? 'active' : product.status,
          activated_at: product.activated_at || new Date().toISOString(),
        })
        .eq('id', product.id)

      if (prodUpdateErr) {
        setError(`Ürün güncellenemedi: ${prodUpdateErr.message}`)
        setSubmitting(false)
        return
      }

      showToast(`${product.display_code} başarıyla güncellendi.`, 'success')
      onSaved(savedBiz)
      onClose()
    } catch {
      setError('Güncelleme sırasında beklenmeyen bir hata oluştu.')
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
            <Edit3 className="w-4 h-4 text-[#10b981]" />
            <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
              Düzenle — {product.display_code}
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
              <ShieldBan className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
              İşletme Adı
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
              Hedef Google Yorum Linki
            </label>
            <input
              type="text"
              required
              value={googleUrl}
              onChange={(e) => setGoogleUrl(e.target.value)}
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
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                NFC Tipi
              </label>
              <select
                value={nfcType}
                onChange={(e) => setNfcType(e.target.value as NfcType)}
                className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
              >
                <option value="standard">Standart</option>
                <option value="anti_metal">Anti-Metal</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
              Notlar
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 hover:bg-[#e8e8ed] dark:hover:text-[#fafafa] cursor-pointer"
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
                  <span>Kaydediliyor...</span>
                </>
              ) : (
                <span>Değişiklikleri Kaydet</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
})

export default EditProductModal
