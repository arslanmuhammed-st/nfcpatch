import Link from 'next/link'
import { QrCode, ShieldAlert } from 'lucide-react'
import { ROUTES } from '@shared/constants'
import ThemeToggle from '@frontend/components/ui/ThemeToggle'

export default function InactivePage() {
  return (
    <main className="min-h-screen bg-[#f7f7f9] dark:bg-[#09090b] text-[#111114] dark:text-[#fafafa] flex flex-col items-center justify-center px-4 py-12 transition-colors duration-200">
      <div className="w-full max-w-md space-y-4">
        <div className="flex justify-end">
          <ThemeToggle className="w-8 h-8" />
        </div>

        <div className="bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-7 sm:p-8 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-500 mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain mx-auto block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-dark.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain mx-auto hidden dark:block"
            />
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] pt-2">
              Bu ürün henüz aktive edilmedi
            </h1>
            <p className="text-sm text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
              Okuttuğunuz NFC / QR kartı sistemde kayıtlıdır ancak henüz bir
              işletmeye tanımlanmamıştır veya geçici olarak durdurulmuştur.
              Aktivasyon tamamlandığında otomatik olarak hedef sayfaya
              yönlendirecektir.
            </p>
          </div>

          <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-xs text-[#5c5e66] dark:text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-emerald-500" />
              Akıllı Yönlendirme Altyapısı
            </span>
            <Link
              href={ROUTES.LOGIN}
              className="text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors font-medium"
            >
              Yönetici Girişi →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
