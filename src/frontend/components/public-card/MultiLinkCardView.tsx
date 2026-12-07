'use client'

import {
  Star,
  MessageCircle,
  ShoppingBag,
  ArrowUpRight,
  Building2,
} from 'lucide-react'
import type { CardPayload } from '@shared/types'
import { InstagramIcon } from '@frontend/components/ui/InstagramIcon'
import { IbanCopyBlock, PublicCardShell } from './CardShell'

export interface MultiLinkCardViewProps {
  displayCode: string
  businessName: string | null
  businessCity: string | null
  payload: CardPayload
}

export default function MultiLinkCardView({
  displayCode,
  businessName,
  businessCity,
  payload,
}: MultiLinkCardViewProps) {
  const links = payload.links || {}

  const multiLinkButtons = [
    links.google_review?.enabled && links.google_review.url
      ? {
          key: 'google_review',
          label: links.google_review.label?.trim() || 'Google Yorum Bırak',
          sublabel: '5 yıldız ile değerlendirin',
          href: links.google_review.url,
          icon: Star,
          iconBg:
            'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-200/80 dark:border-blue-500/25',
          hoverBorder: 'hover:border-blue-300 dark:hover:border-blue-500/40',
        }
      : null,
    links.instagram?.enabled && links.instagram.url
      ? {
          key: 'instagram',
          label: links.instagram.label?.trim() || 'Instagram',
          sublabel: links.instagram.input
            ? `@${links.instagram.input.replace(/^@/, '')}`
            : 'Profilimizi takip edin',
          href: links.instagram.url,
          icon: InstagramIcon as unknown as typeof Star,
          iconBg:
            'bg-pink-50 dark:bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-200/80 dark:border-pink-500/25',
          hoverBorder: 'hover:border-pink-300 dark:hover:border-pink-500/40',
        }
      : null,
    links.whatsapp?.enabled && links.whatsapp.url
      ? {
          key: 'whatsapp',
          label: links.whatsapp.label?.trim() || 'WhatsApp',
          sublabel: 'Hemen mesaj gönderin',
          href: links.whatsapp.url,
          icon: MessageCircle,
          iconBg:
            'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/25',
          hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-500/40',
        }
      : null,
    links.sahibinden?.enabled && links.sahibinden.url
      ? {
          key: 'sahibinden',
          label: links.sahibinden.label?.trim() || 'Sahibinden Mağaza',
          sublabel: 'Güncel ilanlarımızı inceleyin',
          href: links.sahibinden.url,
          icon: ShoppingBag,
          iconBg:
            'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-300/80 dark:border-amber-500/25',
          hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-500/40',
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null)

  const headerTitle =
    payload.title?.trim() || businessName || 'NFCPATCH Dijital Kart'
  const headerSubtitle =
    payload.subtitle?.trim() ||
    (businessCity
      ? `${businessCity} · Akıllı Dijital Kart`
      : 'Tüm bağlantılar tek dokunuşta')

  return (
    <PublicCardShell
      displayCode={displayCode}
      headerTitle={headerTitle}
      headerSubtitle={headerSubtitle}
      icon={<Building2 className="w-7 h-7" />}
    >
      {multiLinkButtons.length > 0 ? (
        <div className="space-y-3">
          {multiLinkButtons.map((btn) => {
            const Icon = btn.icon
            return (
              <a
                key={btn.key}
                href={btn.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`group w-full flex items-center justify-between gap-3.5 p-4 rounded-2xl bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 ${btn.hoverBorder} transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99]`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${btn.iconBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="text-sm sm:text-base font-semibold text-[#1d1d1f] dark:text-[#fafafa] truncate">
                      {btn.label}
                    </p>
                    <p className="text-xs text-[#6e6e73] dark:text-zinc-400 truncate">
                      {btn.sublabel}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#6e6e73] dark:text-zinc-500 group-hover:text-[#10b981] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
              </a>
            )
          })}
        </div>
      ) : !links.iban?.enabled ? (
        <div className="text-center py-8 text-xs text-[#6e6e73] dark:text-zinc-400">
          Bu kart için henüz aktif bağlantı eklenmedi.
        </div>
      ) : null}

      {links.iban?.enabled && links.iban.iban && (
        <div className="pt-1">
          <IbanCopyBlock
            bankName={links.iban.bank_name}
            accountHolder={links.iban.account_holder}
            iban={links.iban.iban}
            note={links.iban.note}
            compact
          />
        </div>
      )}
    </PublicCardShell>
  )
}
