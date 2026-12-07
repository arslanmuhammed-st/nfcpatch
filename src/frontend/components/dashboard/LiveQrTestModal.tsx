'use client'

import React, { useState, useEffect, useMemo } from 'react'
import type { Product } from '@shared/types'
import { getCardDestinationPreview, getSafeCardType } from '@shared/validators'
import { generateQrDataUrl } from '@frontend/utils/qr'
import { copyTextSafe } from '@frontend/utils/clipboard'
import { CardTypeBadge, StatusBadge } from '@frontend/components/ui/badges'
import { QrCode, X, Loader2, Check, Copy, ExternalLink, Smartphone } from 'lucide-react'

interface LiveQrTestModalProps {
  product: Product | null
  onClose: () => void
  siteUrl: string
}

const LiveQrTestModal = React.memo(function LiveQrTestModal({
  product,
  onClose,
  siteUrl,
}: LiveQrTestModalProps) {
  const [urlMode, setUrlMode] = useState<'production' | 'local'>('production')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (product) {
      setUrlMode('production')
      setCopied(false)
    }
  }, [product])

  useEffect(() => {
    if (!product) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [product, onClose])

  const currentUrl = useMemo(() => {
    if (!product) return ''
    if (urlMode === 'local' && typeof window !== 'undefined') {
      return `${window.location.origin}/r/${product.product_code}?s=qr`
    }
    return `${siteUrl}/r/${product.product_code}?s=qr`
  }, [product, urlMode, siteUrl])

  const cardPreviewUrl = useMemo(() => {
    if (!product) return ''
    const ct = getSafeCardType(product.card_type)
    if (ct !== 'iban' && ct !== 'multi_link') return ''
    if (urlMode === 'local' && typeof window !== 'undefined') {
      return `${window.location.origin}/c/${product.product_code}`
    }
    return `${siteUrl}/c/${product.product_code}`
  }, [product, urlMode, siteUrl])

  useEffect(() => {
    if (!currentUrl) {
      setQrDataUrl('')
      return
    }
    let cancelled = false
    generateQrDataUrl(currentUrl, {
      margin: 2,
      width: 360,
      darkColor: '#000000',
      lightColor: '#ffffff',
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('')
      })

    return () => {
      cancelled = true
    }
  }, [currentUrl])

  if (!product) return null

  const destinationPreview = getCardDestinationPreview(product)

  async function handleCopy() {
    if (!currentUrl) return
    const ok = await copyTextSafe(currentUrl)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-[#10b981] flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                Canlı QR Testi — {product.display_code}
              </h2>
              <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400">
                Telefon kamerasıyla okutun veya tarayıcıda test edin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 bg-[#f5f5f7] dark:bg-[#09090b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setUrlMode('production')}
              className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                urlMode === 'production'
                  ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold'
                  : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
              }`}
            >
              Production (nfcpatch.link)
            </button>
            <button
              type="button"
              onClick={() => setUrlMode('local')}
              className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                urlMode === 'local'
                  ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold'
                  : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
              }`}
            >
              Local Test (localhost)
            </button>
          </div>

          <div className="flex flex-col items-center justify-center bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 space-y-3">
            {qrDataUrl ? (
              <div className="bg-white p-3 rounded-xl shadow-md border border-black/[0.05]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt={product.display_code}
                  className="w-48 h-48 object-contain"
                />
              </div>
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-[#6e6e73] dark:text-zinc-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#10b981]" />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="font-mono font-bold text-sm text-[#1d1d1f] dark:text-[#fafafa]">
                {product.display_code}
              </span>
              <CardTypeBadge cardType={product.card_type} />
              <StatusBadge status={product.status} />
            </div>
          </div>

          <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3 space-y-1.5">
            <div className="text-[11px] text-[#6e6e73] dark:text-zinc-400 flex items-center justify-between">
              <span>QR Yönlendirme Adresi:</span>
              <span className="font-mono text-[#10b981] font-medium">
                {urlMode === 'production' ? 'Canlı' : 'Yerel'}
              </span>
            </div>
            <div className="font-mono text-xs text-[#1d1d1f] dark:text-zinc-200 break-all select-all">
              {currentUrl}
            </div>
            <div className="pt-1 border-t border-black/[0.06] dark:border-zinc-800 text-[11px] text-[#6e6e73] dark:text-zinc-400 truncate">
              Hedef:{' '}
              <span className="font-medium text-[#1d1d1f] dark:text-zinc-200">
                {destinationPreview}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#10b981]" />
                  <span className="text-[#10b981]">Kopyalandı!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#6e6e73] dark:text-zinc-400" />
                  <span>Linki Kopyala</span>
                </>
              )}
            </button>

            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Test Et</span>
            </a>
          </div>

          {cardPreviewUrl && (
            <a
              href={cardPreviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 bg-violet-50 dark:bg-violet-500/10 hover:bg-violet-100 dark:hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-500/25 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              <span>Mobil Kart Ekranını Önizle (/c/{product.product_code})</span>
            </a>
          )}
        </div>
      </div>
    </div>
  )
})

export default LiveQrTestModal
