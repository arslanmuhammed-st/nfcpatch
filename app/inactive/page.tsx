import Link from 'next/link'
import { QrCode, ShieldAlert } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

export default function InactivePage() {
  return (
    <main className="min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] flex flex-col items-center justify-center px-4 py-12 transition-colors duration-200">
      <div className="w-full max-w-md space-y-4">
        <div className="flex justify-end">
          <ThemeToggle />
        </div>

        <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-8 shadow-xl dark:shadow-2xl text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-50 dark:bg-[#f59e0b]/10 border border-amber-200 dark:border-[#f59e0b]/25 text-[#f59e0b] mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-light.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain mx-auto block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain mx-auto hidden dark:block"
            />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] pt-2">
              NFCPATCH — Bu ürün henüz aktive edilmedi.
            </h1>
            <p className="text-sm text-[#6e6e73] dark:text-zinc-400 leading-relaxed">
              Okuttuğunuz NFC / QR kartı sistemde kayıtlıdır ancak henüz bir işletmeye tanımlanmamıştır veya geçici olarak durdurulmuştur. İşletme sahibi tarafından aktivasyon tamamlandığında bu kart otomatik olarak ilgili değerlendirme sayfasına yönlendirecektir.
            </p>
          </div>

          <div className="pt-4 border-t border-black/[0.08] dark:border-zinc-800 flex items-center justify-between text-xs text-[#6e6e73] dark:text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-[#10b981]" />
              Akıllı Yönlendirme Altyapısı
            </span>
            <Link
              href="/login"
              className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors font-medium"
            >
              Yönetici Girişi →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
