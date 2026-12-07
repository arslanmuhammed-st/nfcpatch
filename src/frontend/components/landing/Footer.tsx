import Link from 'next/link'
import { MapPin, MessageCircle } from 'lucide-react'
import { ROUTES, WHATSAPP_DEFAULT_CTA_URL } from '@shared/constants'

export default function Footer() {
  return (
    <footer className="border-t border-black/[0.08] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#09090b] py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-[#5c5e66] dark:text-zinc-400">
        <div className="space-y-2.5 max-w-sm">
          <Link href={ROUTES.HOME} className="inline-flex items-center">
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
          <p className="text-xs text-[#5c5e66] dark:text-zinc-500 leading-relaxed">
            İşletmeler için 10 × 10 cm 3 mm şeffaf pleksi akıllı NFC + dinamik
            QR çözümleri.
          </p>
          <div className="flex items-center gap-2 text-[11px] text-[#5c5e66] dark:text-zinc-500">
            <span>© 2026 NFCPATCH</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 text-emerald-500" />
              İzmir / Türkiye
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium">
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
          <a
            href={WHATSAPP_DEFAULT_CTA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </a>
          <Link
            href={ROUTES.LOGIN}
            className="hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
          >
            Yönetim Paneli
          </Link>
        </div>
      </div>
    </footer>
  )
}
