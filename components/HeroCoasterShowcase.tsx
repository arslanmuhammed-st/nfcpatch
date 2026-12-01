'use client'

import { useState, useEffect } from 'react'
import {
  Star,
  Wifi,
  CheckCircle2,
  MessageCircle,
  Landmark,
  ShoppingBag,
  Smartphone,
  QrCode,
  Layers,
} from 'lucide-react'
import { InstagramIcon } from '@/components/icons/InstagramIcon'

interface CoasterVariant {
  id: 'google_review' | 'instagram' | 'whatsapp' | 'iban' | 'sahibinden'
  label: string
  image: string
  fallback: string
  notifTitle: string
  notifSubtitle: string
  notifDomain: string
  pillActive: string
  icon: typeof Star
  showStars?: boolean
}

const COASTER_VARIANTS: CoasterVariant[] = [
  {
    id: 'google_review',
    label: 'Google',
    image: '/template/google_template.jpg',
    fallback: '/template-card.png',
    notifTitle: 'Google Yorumlar',
    notifSubtitle: 'İşletme değerlendirme ekranı açıldı',
    notifDomain: 'nfcpatch.link/r/0001',
    pillActive: 'bg-blue-600 text-white border-blue-500',
    icon: Star,
    showStars: true,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    image: '/template/instagram_template.webp',
    fallback: '/template-card.png',
    notifTitle: 'Instagram Profili',
    notifSubtitle: 'İşletme profil sayfası açıldı',
    notifDomain: 'nfcpatch.link/r/0002',
    pillActive: 'bg-pink-600 text-white border-pink-500',
    icon: InstagramIcon as unknown as typeof Star,
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    image: '/template/whatsapp_template.webp',
    fallback: '/template-card.png',
    notifTitle: 'WhatsApp Sohbet',
    notifSubtitle: 'Hazır mesajlı iletişim ekranı açıldı',
    notifDomain: 'nfcpatch.link/r/0003',
    pillActive: 'bg-emerald-600 text-white border-emerald-500',
    icon: MessageCircle,
  },
  {
    id: 'iban',
    label: 'IBAN',
    image: '/template/iban_template.webp',
    fallback: '/template-card.png',
    notifTitle: 'IBAN Hızlı Ödeme',
    notifSubtitle: 'Tek tıkla kopyalanabilir IBAN ekranı',
    notifDomain: 'nfcpatch.link/r/0004',
    pillActive: 'bg-teal-600 text-white border-teal-500',
    icon: Landmark,
  },
  {
    id: 'sahibinden',
    label: 'Sahibinden',
    image: '/template/sahibinden_template.webp',
    fallback: '/template-card.png',
    notifTitle: 'Sahibinden Mağaza',
    notifSubtitle: 'Güncel ilan vitrini açıldı',
    notifDomain: 'nfcpatch.link/r/0005',
    pillActive: 'bg-amber-500 text-zinc-950 border-amber-400',
    icon: ShoppingBag,
  },
]

export default function HeroCoasterShowcase() {
  const [activeId, setActiveId] = useState<CoasterVariant['id']>('google_review')
  const [simulating, setSimulating] = useState(false)

  const current =
    COASTER_VARIANTS.find((v) => v.id === activeId) || COASTER_VARIANTS[0]

  useEffect(() => {
    if (!simulating) return
    const timer = setTimeout(() => {
      setSimulating(false)
    }, 3400)
    return () => clearTimeout(timer)
  }, [simulating])

  function handleSelectVariant(id: CoasterVariant['id']) {
    setActiveId(id)
    setSimulating(false)
  }

  function handleSimulateTap() {
    setSimulating(false)
    requestAnimationFrame(() => {
      setSimulating(true)
    })
  }

  return (
    <div className="w-full space-y-4">
      {/* Main Physical Product Stage */}
      <div className="relative rounded-3xl bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] p-5 sm:p-8 overflow-hidden">
        {/* Top Dimension & Spec Row */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#5c5e66] dark:text-zinc-400 mb-5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.07] dark:border-white/[0.08] tabular-nums">
            <Layers className="w-3 h-3 text-emerald-500" />
            10 × 10 cm · 3 mm Pleksi
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.07] dark:border-white/[0.08]">
            <Wifi className="w-3 h-3 text-emerald-500" />
            <QrCode className="w-3 h-3 text-emerald-500" />
            <span>NFC + QR</span>
          </span>
        </div>

        {/* Lightweight Interactive Phone Tap Notification Banner */}
        <div
          aria-live="polite"
          className={`pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2.5rem)] max-w-xs transition-all duration-300 ease-out ${
            simulating
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 -translate-y-3'
          }`}
        >
          <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-[#111114]/95 dark:bg-[#18181b]/95 backdrop-blur-xl border border-emerald-500/35 text-white shadow-2xl">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold truncate">
                  {current.notifTitle}
                </p>
                <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                  NFC / QR
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                {current.showStars && (
                  <div className="flex items-center gap-0.5 text-amber-400 shrink-0">
                    <Star className="w-2.5 h-2.5 fill-amber-400" />
                    <Star className="w-2.5 h-2.5 fill-amber-400" />
                    <Star className="w-2.5 h-2.5 fill-amber-400" />
                    <Star className="w-2.5 h-2.5 fill-amber-400" />
                    <Star className="w-2.5 h-2.5 fill-amber-400" />
                  </div>
                )}
                <p className="text-[11px] text-zinc-300 truncate">
                  {current.notifSubtitle}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Prominent 10×10 cm Square Acrylic Coaster + EVA Backing Depth */}
        <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[390px] py-2">
          {simulating && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[32px] border-2 border-emerald-500/50 animate-ping"
            />
          )}

          {/* Subtle Dark EVA Backing Edge Cue Underneath */}
          <div
            aria-hidden="true"
            className="absolute inset-x-3 -bottom-1.5 h-6 rounded-b-[28px] bg-zinc-900 dark:bg-black border border-black/40 dark:border-white/[0.06]"
          />

          {/* 3mm Transparent Acrylic Frame */}
          <div
            className={`relative p-2.5 sm:p-3 rounded-[28px] bg-gradient-to-br from-white/95 via-zinc-100/80 to-zinc-200/70 dark:from-white/[0.14] dark:via-white/[0.06] dark:to-white/[0.03] border border-black/[0.1] dark:border-white/[0.16] shadow-[0_24px_48px_-18px_rgba(0,0,0,0.28)] dark:shadow-[0_28px_60px_-18px_rgba(0,0,0,0.85)] transition-transform duration-300 ${
              simulating ? 'scale-[1.01]' : ''
            }`}
          >
            {/* Square 1:1 Artwork Surface */}
            <div className="relative aspect-square rounded-[20px] overflow-hidden bg-white border border-black/[0.06]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={current.id}
                src={`${current.image}?v=2`}
                alt={`NFCPATCH 10×10 cm 3 mm Şeffaf Pleksi ${current.label} Ürünü`}
                onError={(e) => {
                  const target = e.currentTarget
                  if (!target.src.endsWith(current.fallback)) {
                    target.src = current.fallback
                  }
                }}
                className="w-full h-full object-cover"
              />
              {/* Subtle Glass Reflection Sheath */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/20"
              />
            </div>
          </div>
        </div>

        {/* Bottom Physical Cues + Tap Preview Button */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-black/[0.07] dark:border-white/[0.07]">
          <div className="flex items-center gap-2 text-[11px] text-[#5c5e66] dark:text-zinc-400">
            <Smartphone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span className="font-mono">{current.notifDomain}</span>
          </div>

          <button
            type="button"
            onClick={handleSimulateTap}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 border border-black/[0.08] dark:border-white/[0.1] px-3.5 py-1.5 text-xs font-medium text-[#111114] dark:text-zinc-200 transition-colors cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Dokunma Önizlemesi</span>
          </button>
        </div>
      </div>

      {/* Compact 5-Template Selector Pills */}
      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        {COASTER_VARIANTS.map((variant) => {
          const Icon = variant.icon
          const isActive = variant.id === activeId
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => handleSelectVariant(variant.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                isActive
                  ? variant.pillActive
                  : 'bg-white dark:bg-[#111114] text-[#5c5e66] dark:text-zinc-400 border-black/[0.08] dark:border-white/[0.08] hover:text-[#111114] dark:hover:text-zinc-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{variant.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
