'use client'

import React, { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import QRCode from 'qrcode'
import { Product, getProductBusiness } from '@/types/database'
import { getCardDestinationPreview } from '@/utils/cards'
import { CardTypeBadge, StatusBadge } from './shared'
import { Drawer, Badge, Skeleton } from '@/components/ui/primitives'
import {
  QrCode,
  Wifi,
  Copy,
  ExternalLink,
  Building2,
  MapPin,
  Clock,
  Zap,
  Edit3,
  Power,
  Printer,
  KeyRound,
  Cpu,
} from 'lucide-react'

interface CardDetailDrawerProps {
  product: Product | null
  onClose: () => void
  supabase: SupabaseClient
  siteUrl: string
  initialCounts?: { qr: number; nfc: number; total: number }
  togglingStatus?: boolean
  onActivate: (product: Product) => void
  onEdit: (product: Product) => void
  onTest: (product: Product) => void
  onToggleStatus: (product: Product) => void
  onPrintSingle: (productId: string) => void
  onCopyText: (text: string, label: string) => void
}

function formatLastScan(iso: string | null): string {
  if (!iso) return 'Henüz okutulmadı'
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export default function CardDetailDrawer({
  product,
  onClose,
  supabase,
  siteUrl,
  initialCounts,
  togglingStatus = false,
  onActivate,
  onEdit,
  onTest,
  onToggleStatus,
  onPrintSingle,
  onCopyText,
}: CardDetailDrawerProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [loadingStats, setLoadingStats] = useState(false)
  const [stats, setStats] = useState<{
    qr: number
    nfc: number
    total: number
    lastActivity: string | null
  }>({
    qr: initialCounts?.qr ?? 0,
    nfc: initialCounts?.nfc ?? 0,
    total: initialCounts?.total ?? 0,
    lastActivity: null,
  })

  useEffect(() => {
    if (!product) {
      setQrDataUrl(null)
      return
    }

    let cancelled = false
    const qrUrl = `${siteUrl}/r/${product.product_code}?s=qr`

    QRCode.toDataURL(qrUrl, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 320,
      color: { dark: '#09090b', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null)
      })

    setLoadingStats(true)
    setStats({
      qr: initialCounts?.qr ?? 0,
      nfc: initialCounts?.nfc ?? 0,
      total: initialCounts?.total ?? 0,
      lastActivity: null,
    })

    supabase
      .from('scan_events')
      .select('source, created_at')
      .eq('product_id', product.id)
      .order('created_at', { ascending: false })
      .limit(2000)
      .then(({ data }) => {
        if (cancelled) return
        if (data) {
          let qr = 0
          let nfc = 0
          let lastActivity: string | null = null
          for (const ev of data as { source: string; created_at: string }[]) {
            if (!lastActivity) lastActivity = ev.created_at
            if (ev.source === 'qr') qr += 1
            else if (ev.source === 'nfc') nfc += 1
          }
          setStats({
            qr,
            nfc,
            total: data.length,
            lastActivity,
          })
        }
        setLoadingStats(false)
      })

    return () => {
      cancelled = true
    }
  }, [product, siteUrl, supabase, initialCounts?.qr, initialCounts?.nfc, initialCounts?.total])

  const biz = product ? getProductBusiness(product) : null
  const redirectUrl = product ? `${siteUrl}/r/${product.product_code}` : ''
  const nfcUrl = product ? `${siteUrl}/r/${product.product_code}?s=nfc` : ''
  const destPreview = product ? getCardDestinationPreview(product) : ''

  return (
    <Drawer
      isOpen={Boolean(product)}
      onClose={onClose}
      widthClass="max-w-md"
      title={
        product ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono font-bold text-base">
              {product.display_code}
            </span>
            <StatusBadge status={product.status} />
          </div>
        ) : (
          'Kart Detayı'
        )
      }
      subtitle={
        product ? (
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <CardTypeBadge cardType={product.card_type} />
            <Badge tone="neutral">
              <Cpu className="w-3 h-3" />
              {product.nfc_type === 'anti_metal'
                ? 'Anti-Metal Çip'
                : 'Standart NTAG213'}
            </Badge>
          </div>
        ) : undefined
      }
    >
      {product && (
        <div className="space-y-5">
          {/* Live QR Code Preview */}
          <div className="rounded-2xl bg-black/[0.02] dark:bg-[#09090b] border border-black/[0.08] dark:border-white/[0.08] p-4 flex flex-col items-center gap-3">
            <div className="w-40 h-40 rounded-xl bg-white p-2 border border-black/[0.08] flex items-center justify-center shadow-xs">
              {qrDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrDataUrl}
                  alt={`${product.display_code} QR Kodu`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Skeleton className="w-full h-full rounded-lg" />
              )}
            </div>
            <p className="text-[11px] font-mono text-[#5c5e66] dark:text-zinc-400 text-center break-all">
              {redirectUrl}
            </p>
          </div>

          {/* Read Metrics */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-black/[0.02] dark:bg-[#18181b] border border-black/[0.07] dark:border-white/[0.07] p-3">
              <p className="text-[11px] text-[#5c5e66] dark:text-zinc-400">
                Toplam
              </p>
              {loadingStats ? (
                <Skeleton className="h-6 w-10 mt-1" />
              ) : (
                <p className="text-lg font-mono font-semibold tabular-nums text-[#111114] dark:text-[#fafafa] mt-0.5">
                  {stats.total.toLocaleString('tr-TR')}
                </p>
              )}
            </div>
            <div className="rounded-xl bg-black/[0.02] dark:bg-[#18181b] border border-black/[0.07] dark:border-white/[0.07] p-3">
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                <QrCode className="w-3 h-3" />
                QR
              </p>
              {loadingStats ? (
                <Skeleton className="h-6 w-10 mt-1" />
              ) : (
                <p className="text-lg font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {stats.qr.toLocaleString('tr-TR')}
                </p>
              )}
            </div>
            <div className="rounded-xl bg-black/[0.02] dark:bg-[#18181b] border border-black/[0.07] dark:border-white/[0.07] p-3">
              <p className="text-[11px] text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                <Wifi className="w-3 h-3" />
                NFC
              </p>
              {loadingStats ? (
                <Skeleton className="h-6 w-10 mt-1" />
              ) : (
                <p className="text-lg font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                  {stats.nfc.toLocaleString('tr-TR')}
                </p>
              )}
            </div>
          </div>

          {/* Last Activity */}
          <div className="flex items-center justify-between text-xs px-3.5 py-2.5 rounded-xl bg-black/[0.02] dark:bg-[#18181b] border border-black/[0.07] dark:border-white/[0.07]">
            <span className="inline-flex items-center gap-1.5 text-[#5c5e66] dark:text-zinc-400">
              <Clock className="w-3.5 h-3.5 text-emerald-500" />
              Son Aktivite
            </span>
            <span className="font-mono text-[11px] text-[#111114] dark:text-zinc-200 tabular-nums">
              {loadingStats ? 'Yükleniyor...' : formatLastScan(stats.lastActivity)}
            </span>
          </div>

          {/* Assigned Business & Destination */}
          <div className="rounded-2xl bg-black/[0.02] dark:bg-[#18181b] border border-black/[0.07] dark:border-white/[0.07] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#5c5e66] dark:text-zinc-400">
                  Atanan İşletme
                </p>
                {biz ? (
                  <div className="mt-1">
                    <p className="text-sm font-semibold text-[#111114] dark:text-[#fafafa] flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">{biz.business_name}</span>
                    </p>
                    {biz.city && (
                      <p className="text-xs text-[#5c5e66] dark:text-zinc-400 inline-flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />
                        {biz.city}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#5c5e66] dark:text-zinc-500 italic mt-1">
                    {product.status === 'unassigned'
                      ? 'Henüz bir işletmeye atanmadı'
                      : 'Bağımsız kart (işletme bağlantısız)'}
                  </p>
                )}
              </div>

              {biz?.access_token && (
                <button
                  type="button"
                  onClick={() =>
                    onCopyText(
                      `${siteUrl}/b/${biz.access_token}`,
                      'Müşteri paneli linki'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.09] text-[#111114] dark:text-zinc-200 hover:border-emerald-500/40 cursor-pointer shrink-0"
                >
                  <KeyRound className="w-3 h-3 text-emerald-500" />
                  <span>Panel Linki</span>
                </button>
              )}
            </div>

            <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.07]">
              <p className="text-[11px] font-medium text-[#5c5e66] dark:text-zinc-400">
                Hedef / Yönlendirme Özeti
              </p>
              <p className="mt-1 text-xs font-mono text-[#111114] dark:text-zinc-200 break-all">
                {product.status === 'unassigned'
                  ? 'Kart aktive edildiğinde hedef burada görünür.'
                  : destPreview}
              </p>
            </div>
          </div>

          {/* Quick Copy URLs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-[#09090b] border border-black/[0.07] dark:border-white/[0.07]">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-[#5c5e66] dark:text-zinc-500 font-semibold">
                  Yönlendirme Linki
                </p>
                <p className="text-xs font-mono text-[#111114] dark:text-zinc-200 truncate">
                  {redirectUrl}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onCopyText(redirectUrl, 'Kart linki')}
                  className="p-1.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.07] text-[#5c5e66] dark:text-zinc-300 cursor-pointer"
                  title="Linki Kopyala"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <a
                  href={redirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.07] text-[#5c5e66] dark:text-zinc-300"
                  title="Yeni Sekmede Aç"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/[0.02] dark:bg-[#09090b] border border-black/[0.07] dark:border-white/[0.07]">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400 font-semibold">
                  NFC Çip URL (NTAG213)
                </p>
                <p className="text-xs font-mono text-[#111114] dark:text-zinc-200 truncate">
                  {nfcUrl}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCopyText(nfcUrl, 'NFC URL')}
                className="p-1.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.07] text-amber-600 dark:text-amber-400 cursor-pointer shrink-0"
                title="NFC URL Kopyala"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Wired Existing Actions */}
          <div className="pt-2 border-t border-black/[0.07] dark:border-white/[0.07] space-y-2">
            {product.status === 'unassigned' ? (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onActivate(product)
                }}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Kartı Aktive Et</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onEdit(product)
                  }}
                  className="inline-flex items-center justify-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2.5 px-3 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Düzenle</span>
                </button>
                <button
                  type="button"
                  disabled={togglingStatus}
                  onClick={() => onToggleStatus(product)}
                  className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                    product.status === 'active'
                      ? 'bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25'
                      : 'bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>
                    {product.status === 'active' ? 'Durdur' : 'Aktifleştir'}
                  </span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onTest(product)}
                className="inline-flex items-center justify-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#111114] dark:text-zinc-200 border border-black/[0.09] dark:border-white/[0.09] font-medium py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-500" />
                <span>Test Et</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose()
                  onPrintSingle(product.id)
                }}
                className="inline-flex items-center justify-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#111114] dark:text-zinc-200 border border-black/[0.09] dark:border-white/[0.09] font-medium py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-500" />
                <span>Tekli PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Drawer>
  )
}
