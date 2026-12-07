'use client'

import { Star, MessageCircle, Landmark, ShoppingBag } from 'lucide-react'
import { InstagramIcon } from '@frontend/components/ui/InstagramIcon'

export interface CoasterVariant {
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

export const COASTER_VARIANTS: CoasterVariant[] = [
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

interface TemplateSwitcherProps {
  activeId: CoasterVariant['id']
  onSelect: (id: CoasterVariant['id']) => void
}

export default function TemplateSwitcher({
  activeId,
  onSelect,
}: TemplateSwitcherProps) {
  return (
    <div className="flex items-center justify-center gap-1.5 flex-wrap">
      {COASTER_VARIANTS.map((variant) => {
        const Icon = variant.icon
        const isActive = variant.id === activeId
        return (
          <button
            key={variant.id}
            type="button"
            onClick={() => onSelect(variant.id)}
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
  )
}
