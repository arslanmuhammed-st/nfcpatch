'use client'

import { useState, useEffect } from 'react'
import {
  Zap,
  Smartphone,
  RefreshCw,
  Star,
  Wifi,
  CheckCircle2,
  MessageCircle,
  Landmark,
  ShoppingBag,
} from 'lucide-react'
import { InstagramIcon } from '@/components/icons/InstagramIcon'

interface CoasterVariant {
  id: 'google_review' | 'instagram' | 'whatsapp' | 'iban' | 'sahibinden'
  label: string
  image: string
  fallback: string
  notifTitle: string
  notifSubtitle: string
  accentText: string
  accentGlow: string
  pillActive: string
  icon: typeof Star
  showStars?: boolean
}

const COASTER_VARIANTS: CoasterVariant[] = [
  {
    id: 'google_review',
    label: 'Google Yorum',
    image: '/template/google_template.jpg',
    fallback: '/template-card.png',
    notifTitle: 'Google Yorumlar',
    notifSubtitle: '5 Yıldız Ekranı Açıldı',
    accentText: 'text-blue-600 dark:text-blue-400',
    accentGlow:
      'bg-[radial-gradient(circle_at_50%_40%,rgba(37,99,235,0.10),transparent_65%)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(37,99,235,0.16),transparent_65%)]',
    pillActive:
      'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/20',
    icon: Star,
    showStars: true,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    image: '/template/instagram_template.webp',
    fallback: '/template-card.png',
    notifTitle: 'Instagram Profili',
    notifSubtitle: 'Takip Etme Ekranı Açıldı',
    accentText: 'text-pink-600 dark:text-pink-400',
    accentGlow:
      'bg-[radial-gradient(circle_at_50%_40%,rgba(219,39,119,0.10),transparent_65%)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(219,39,119,0.16),transparent_65%)]',
    pillActive:
      'bg-pink-600 text-white border-pink-600 shadow-sm shadow-pink-600/20',
    icon: InstagramIcon as unknown as typeof Star,
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    image: '/template/whatsapp_template.webp',
    fallback: '/template-card.png',
    notifTitle: 'WhatsApp Sohbet',
    notifSubtitle: 'Hazır Mesajlı Sohbet Başladı',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentGlow:
      'bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.10),transparent_65%)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.16),transparent_65%)]',
    pillActive:
      'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/20',
    icon: MessageCircle,
  },
  {
    id: 'iban',
    label: 'IBAN Ödeme',
    image: '/template/iban_template.webp',
    fallback: '/template-card.png',
    notifTitle: 'IBAN Hızlı Ödeme',
    notifSubtitle: 'TR... IBAN Tek Tıkla Kopyalandı ✓',
    accentText: 'text-teal-600 dark:text-teal-400',
    accentGlow:
      'bg-[radial-gradient(circle_at_50%_40%,rgba(13,148,136,0.10),transparent_65%)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(13,148,136,0.16),transparent_65%)]',
    pillActive:
      'bg-teal-600 text-white border-teal-600 shadow-sm shadow-teal-600/20',
    icon: Landmark,
  },
  {
    id: 'sahibinden',
    label: 'Sahibinden',
    image: '/template/sahibinden_template.webp',
    fallback: '/template-card.png',
    notifTitle: 'Sahibinden Mağaza',
    notifSubtitle: 'Güncel İlanlar Sayfası Açıldı',
    accentText: 'text-amber-600 dark:text-amber-400',
    accentGlow:
      'bg-[radial-gradient(circle_at_50%_40%,rgba(245,158,11,0.12),transparent_65%)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(245,158,11,0.16),transparent_65%)]',
    pillActive:
      'bg-amber-500 text-zinc-950 border-amber-500 shadow-sm shadow-amber-500/20',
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
    }, 3600)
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
    <div id="kart-turleri" className="scroll-mt-24 max-w-4xl mx-auto mt-12 sm:mt-14 space-y-5">
      {/* Interactive 5-Template Switcher */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {COASTER_VARIANTS.map((variant) => {
          const Icon = variant.icon
          const isActive = variant.id === activeId
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => handleSelectVariant(variant.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-[13px] font-semibold border transition-all duration-200 cursor-pointer ${
                isActive
                  ? variant.pillActive
                  : 'bg-[#f5f5f7] dark:bg-[#18181b] text-[#6e6e73] dark:text-zinc-300 border-black/[0.08] dark:border-zinc-800 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] hover:border-black/20 dark:hover:border-zinc-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{variant.label}</span>
            </button>
          )
        })}
      </div>

      {/* Physical Coaster Stage */}
      <div className="relative rounded-[36px] bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 px-6 py-10 sm:p-14 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.08)] dark:shadow-[0_32px_80px_-24px_rgba(0,0,0,0.6)] overflow-hidden transition-all duration-500">
        {/* Dynamic Ambient Radial Highlight */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-all duration-500 ${current.accentGlow}`}
        />

        {/* Animated Smartphone Notification Banner */}
        <div
          aria-live="polite"
          className={`pointer-events-none absolute top-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2.5rem)] max-w-sm transition-all duration-500 ease-out ${
            simulating
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 -translate-y-4 scale-95'
          }`}
        >
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/15 ring-1 ring-inset ring-white/60 dark:ring-white/10 shadow-[0_20px_40px_-12px_rgba(0,0,0,0.2)] dark:shadow-[0_20px_40px_-12px_rgba(0,0,0,0.75)]">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-[#10b981]" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] truncate">
                  {current.notifTitle}
                </p>
                <span className="text-[10px] font-medium tabular-nums text-[#10b981] shrink-0">
                  Az önce
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                {current.showStars && (
                  <div className="flex items-center gap-0.5 text-[#f59e0b] shrink-0">
                    <Star className="w-3 h-3 fill-[#f59e0b]" />
                    <Star className="w-3 h-3 fill-[#f59e0b]" />
                    <Star className="w-3 h-3 fill-[#f59e0b]" />
                    <Star className="w-3 h-3 fill-[#f59e0b]" />
                    <Star className="w-3 h-3 fill-[#f59e0b]" />
                  </div>
                )}
                <span className="text-[11px] text-[#6e6e73] dark:text-zinc-300 truncate">
                  {current.notifSubtitle}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Spec Badges (Desktop) */}
        <div className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-black/[0.08] dark:border-zinc-800 ring-1 ring-inset ring-white/60 dark:ring-white/5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.12)] text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] absolute top-10 left-10 z-20 transition-transform duration-500 hover:-translate-y-0.5">
          <Zap className="w-3.5 h-3.5 text-[#10b981]" />
          <span className="tabular-nums">1 Saniyede Açılır</span>
        </div>

        <div className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-black/[0.08] dark:border-zinc-800 ring-1 ring-inset ring-white/60 dark:ring-white/5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.12)] text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] absolute top-24 right-10 z-20 transition-transform duration-500 hover:-translate-y-0.5">
          <Smartphone className="w-3.5 h-3.5 text-[#1d1d1f] dark:text-[#fafafa]" />
          <span>Uygulama Gerekmez</span>
        </div>

        <div className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-black/[0.08] dark:border-zinc-800 ring-1 ring-inset ring-white/60 dark:ring-white/5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.12)] text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] absolute bottom-10 left-12 z-20 transition-transform duration-500 hover:-translate-y-0.5">
          <RefreshCw className="w-3.5 h-3.5 text-[#10b981]" />
          <span>Uzaktan Güncellenir</span>
        </div>

        {/* Realistic 3mm Clear Acrylic Coaster Frame */}
        <div className="relative z-10 max-w-[300px] sm:max-w-[360px] mx-auto">
          {simulating && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-[38px] border-2 border-[#10b981]/60 animate-ping"
            />
          )}

          <div
            className={`relative p-3 sm:p-3.5 rounded-[30px] bg-gradient-to-br from-white/95 via-white/75 to-white/50 dark:from-zinc-700/65 dark:via-zinc-800/50 dark:to-zinc-900/70 backdrop-blur-xl border border-black/[0.08] dark:border-white/15 ring-1 ring-inset ring-white/80 dark:ring-white/15 shadow-[0_28px_60px_-16px_rgba(0,0,0,0.18),inset_0_1px_1px_rgba(255,255,255,1)] dark:shadow-[0_28px_60px_-16px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all duration-500 ${
              simulating ? 'scale-[1.015] ring-[#10b981]/40 dark:ring-[#10b981]/40' : ''
            }`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[30px] bg-gradient-to-tr from-transparent via-white/35 to-white/10 dark:via-white/10 dark:to-transparent"
            />

            <div className="relative rounded-[22px] overflow-hidden bg-white border border-black/[0.05] dark:border-white/10 ring-1 ring-inset ring-black/[0.04] dark:ring-white/10 aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={current.id}
                src={current.image}
                alt={`NFCPATCH 10×10 cm 3mm Şeffaf Pleksi ${current.label} Standı`}
                onError={(e) => {
                  const target = e.currentTarget
                  if (!target.src.endsWith(current.fallback)) {
                    target.src = current.fallback
                  }
                }}
                className="w-full h-full object-cover transition-opacity duration-300"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/[0.04] dark:from-white/15 dark:via-transparent dark:to-black/20"
              />
            </div>
          </div>

          {/* Interactive Simulation Trigger */}
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={handleSimulateTap}
              className="group inline-flex items-center gap-2 rounded-full bg-white/90 dark:bg-zinc-900/90 hover:bg-white dark:hover:bg-zinc-800 backdrop-blur-md border border-black/[0.08] dark:border-zinc-700/80 ring-1 ring-inset ring-white/60 dark:ring-white/5 px-4 py-2 text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10b981] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10b981]" />
              </span>
              <Wifi className="w-3.5 h-3.5 text-[#10b981] transition-transform duration-300 group-hover:scale-110" />
              <span>Canlı Dokunma Simülasyonu ({current.label})</span>
            </button>
          </div>
        </div>

        {/* Mobile Spec Badges */}
        <div className="mt-6 flex md:hidden flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] shadow-sm">
            <Zap className="w-3.5 h-3.5 text-[#10b981]" />
            <span className="tabular-nums">1 Saniyede Açılır</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] shadow-sm">
            <Smartphone className="w-3.5 h-3.5 text-[#1d1d1f] dark:text-[#fafafa]" />
            Uygulama Gerekmez
          </span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] shadow-sm">
            <RefreshCw className="w-3.5 h-3.5 text-[#10b981]" />
            Uzaktan Güncellenir
          </span>
        </div>
      </div>
    </div>
  )
}
