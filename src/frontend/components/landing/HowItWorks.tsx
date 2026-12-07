import { Smartphone, Wifi, ArrowUpRight, Info } from 'lucide-react'

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Dokundur veya Okut',
    description:
      'Müşteri telefonunu 10 × 10 cm pleksi ürün üzerindeki NFC alanına yaklaştırır ya da kamerasıyla baskılı QR kodu okutur.',
    icon: Smartphone,
  },
  {
    step: '02',
    title: 'Seçilen Bağlantı Açılır',
    description:
      'Ek uygulama gerekmeden NFCPATCH dinamik yönlendirme altyapısı üzerinden işletmenizin belirlediği dijital hedef açılır.',
    icon: Wifi,
  },
  {
    step: '03',
    title: 'Müşteri İşletmeye Ulaşır',
    description:
      'Müşteri doğrudan Google yorum bırakır, Instagram hesabınızı takip eder, WhatsApp’tan yazar veya IBAN bilgisini kopyalar.',
    icon: ArrowUpRight,
  },
]

export default function HowItWorks() {
  return (
    <section
      id="nasil-calisir"
      className="scroll-mt-20 border-t border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0d0d10] py-16 sm:py-24 px-4 sm:px-6"
    >
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            Nasıl Çalışır?
          </p>
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] leading-[1.12]">
            Üç adımda fiziksel temastan dijital bağlantıya.
          </h2>
          <p className="text-sm sm:text-base text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
            Müşteriniz için uygulama indirme veya arama zahmeti olmadan
            saniyeler içinde çalışan akış.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.step}
                className="rounded-2xl bg-[#f7f7f9] dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] p-6 sm:p-7 flex flex-col justify-between gap-6"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    Adım {item.step}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center text-[#111114] dark:text-zinc-200">
                    <Icon className="w-4 h-4 text-emerald-500" />
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-semibold tracking-tight text-[#111114] dark:text-[#fafafa]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="rounded-2xl bg-black/[0.025] dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] px-4 sm:px-5 py-3.5 flex items-start gap-3 text-xs sm:text-[13px] text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
          <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <p>
            <strong className="font-medium text-[#111114] dark:text-zinc-200">
              Cihaz uyumluluğu notu:
            </strong>{' '}
            NFC okuma deneyimi telefon modeline, NFC ayarının açık olmasına ve
            cihazın onay bildirimine göre değişebilir. NFC desteklemeyen veya
            kapalı cihazlar için ürün üzerindeki yüksek kontrastlı QR kod tüm
            akıllı telefon kameralarıyla evrensel olarak çalışır.
          </p>
        </div>
      </div>
    </section>
  )
}
