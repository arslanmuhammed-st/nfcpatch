import Link from 'next/link'
import { Lock, MessageCircle } from 'lucide-react'
import { ROUTES, WHATSAPP_DEFAULT_CTA_URL } from '@shared/constants'
import ThemeToggle from '@frontend/components/ui/ThemeToggle'

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.08] dark:border-white/[0.08] bg-white/85 dark:bg-[#09090b]/85 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href={ROUTES.HOME} className="flex items-center shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="NFCPATCH"
            className="h-9 w-auto object-contain block dark:hidden"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-dark.png"
            alt="NFCPATCH"
            className="h-9 w-auto object-contain hidden dark:block"
          />
        </Link>

        <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#5c5e66] dark:text-zinc-400">
          <a
            href="#nasil-calisir"
            className="hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
          >
            Nasıl Çalışır
          </a>
          <a
            href="#desteklenen-baglantilar"
            className="hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
          >
            Bağlantılar
          </a>
          <a
            href="#urun-kalitesi"
            className="hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
          >
            Ürün Kalitesi
          </a>
          <a
            href="#paketler"
            className="hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
          >
            Paketler
          </a>
          <a
            href="#sss"
            className="hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
          >
            SSS
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle className="w-9 h-9" />

          <Link
            href={ROUTES.LOGIN}
            aria-label="Yönetim Paneli Girişi"
            title="Yönetim Paneli"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#111114] hover:bg-black/[0.04] dark:hover:bg-[#18181b] text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
          >
            <Lock className="w-4 h-4" />
          </Link>

          <a
            href={WHATSAPP_DEFAULT_CTA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-3.5 sm:px-4 py-2 text-xs sm:text-[13px] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">WhatsApp&apos;tan Teklif Al</span>
            <span className="sm:hidden">Teklif Al</span>
          </a>
        </div>
      </div>
    </header>
  )
}
