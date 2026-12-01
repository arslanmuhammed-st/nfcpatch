import React from 'react'
import { CardType, ProductStatus } from '@/types/database'
import { CARD_TYPE_META, getSafeCardType } from '@/utils/cards'
import {
  Star,
  MessageCircle,
  Landmark,
  ShoppingBag,
  Layers,
} from 'lucide-react'
import { InstagramIcon } from '@/components/icons/InstagramIcon'

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

export function StatusBadge({ status }: { status: ProductStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-500/20 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] dark:bg-emerald-400 animate-pulse" />
        Aktif
      </span>
    )
  }
  if (status === 'unassigned') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-[#f59e0b]/10 text-amber-700 dark:text-[#f59e0b] border border-amber-200/80 dark:border-[#f59e0b]/25 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
        Boşta
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-500/20 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400" />
      Pasif
    </span>
  )
}

export function CardTypeIcon({
  cardType,
  className = 'w-3.5 h-3.5',
}: {
  cardType?: CardType | string | null
  className?: string
}) {
  const safe = getSafeCardType(cardType)
  switch (safe) {
    case 'google_review':
      return <Star className={className} />
    case 'instagram':
      return <InstagramIcon className={className} />
    case 'whatsapp':
      return <MessageCircle className={className} />
    case 'iban':
      return <Landmark className={className} />
    case 'sahibinden':
      return <ShoppingBag className={className} />
    case 'multi_link':
      return <Layers className={className} />
  }
}

export function CardTypeBadge({
  cardType,
  short = false,
}: {
  cardType?: CardType | string | null
  short?: boolean
}) {
  const safe = getSafeCardType(cardType)
  const meta = CARD_TYPE_META[safe]

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${meta.badgeClass}`}
    >
      <CardTypeIcon cardType={safe} className="w-3 h-3 shrink-0" />
      <span>{short ? meta.shortLabel : meta.label}</span>
    </span>
  )
}
