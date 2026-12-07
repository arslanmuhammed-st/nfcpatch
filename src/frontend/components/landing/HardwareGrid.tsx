import {
  Star,
  MessageCircle,
  Landmark,
  ShoppingBag,
  Sparkles,
  Maximize2,
  Layers,
  ShieldCheck,
  Cpu,
  QrCode,
  RefreshCw,
} from 'lucide-react'
import { InstagramIcon } from '@frontend/components/ui/InstagramIcon'

const SUPPORTED_DESTINATIONS = [
  {
    title: 'Google Yorumlar',
    useCase: 'Kasa önü & masa değerlendirme',
    description:
      'Müşterilerinizi arama yaptırmadan doğrudan Google İşletme Profili yorum ekranına yönlendirir.',
    icon: Star,
    badgeClass:
      'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25',
  },
  {
    title: 'Instagram',
    useCase: 'Profil ziyareti & takipçi artışı',
    description:
      'Masadaki veya mağazanızdaki ziyaretçileri tek dokunuşla doğrudan Instagram profilinize taşır.',
    icon: InstagramIcon as unknown as typeof Star,
    badgeClass:
      'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/25',
  },
  {
    title: 'WhatsApp',
    useCase: 'Hızlı sipariş, randevu & destek',
    description:
      'Numara kaydetme zahmeti olmadan hazır karşılama mesajıyla doğrudan WhatsApp sohbeti başlatır.',
    icon: MessageCircle,
    badgeClass:
      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  },
  {
    title: 'IBAN',
    useCase: 'Hatasız ve hızlı havale / EFT',
    description:
      'Banka adı, alıcı ünvanı ve okunaklı IBAN bilgisini tek tıkla kopyalanabilir mobil ekranda sunar.',
    icon: Landmark,
    badgeClass:
      'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/25',
  },
  {
    title: 'Sahibinden',
    useCase: 'Oto galeri & emlak ilan vitrini',
    description:
      'Ziyaretçileri doğrudan Sahibinden mağaza profilinize veya güncel ilan sayfanıza ulaştırır.',
    icon: ShoppingBag,
    badgeClass:
      'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
  },
  {
    title: 'Çoklu Link',
    useCase: 'Tüm kanallar tek mobil sayfada',
    description:
      'Google Yorum, Instagram, WhatsApp, Sahibinden ve IBAN bağlantılarını tek temiz sayfada birleştirir.',
    icon: Sparkles,
    badgeClass:
      'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25',
  },
]

const PRODUCT_LAYERS = [
  {
    layer: '01',
    title: '3 mm Şeffaf Pleksi Yüzey',
    detail: '10 × 10 cm kare formatta net, parlak ve korumalı akrilik üst katman',
  },
  {
    layer: '02',
    title: 'Ters UV Baskı & Baskılı QR Kod',
    detail: 'Pleksi alt yüzeyine uygulanan yüksek kontrastlı grafik ve QR baskı',
  },
  {
    layer: '03',
    title: 'Entegre NFC Çip',
    detail: 'Standart NTAG213 veya metal yüzeyler için Anti-Metal çip entegrasyonu',
  },
  {
    layer: '04',
    title: 'Kaymaz EVA Taban',
    detail: 'Ahşap, cam ve mermer yüzeylerde sabit duruş sağlayan yumuşak alt taban',
  },
]

const VERIFIED_SPECS = [
  {
    icon: Maximize2,
    title: '10 × 10 cm Kare Tasarım',
    detail: 'Masaüstü, kasa önü ve karşılama bankoları için dengeli kare form.',
  },
  {
    icon: Layers,
    title: '3 mm Şeffaf Pleksi',
    detail: 'Baskıyı dış temaslara karşı koruyan 3 mm şeffaf akrilik katman.',
  },
  {
    icon: Sparkles,
    title: 'Ters UV Baskı',
    detail: 'Pleksi arkasından uygulanan net tipografi ve canlı marka renkleri.',
  },
  {
    icon: ShieldCheck,
    title: 'Kaymaz EVA Taban',
    detail: 'Tezgâh ve masa yüzeylerini çizmeden yerinde duran alt kaplama.',
  },
  {
    icon: Cpu,
    title: 'Entegre NFC Çip',
    detail: 'Standart yüzeyler için NTAG213, metal yüzeyler için Anti-Metal opsiyonu.',
  },
  {
    icon: QrCode,
    title: 'Baskılı QR Kod',
    detail: 'Her cihazda kamera ile anında taranabilen yüksek kontrastlı QR alanı.',
  },
  {
    icon: RefreshCw,
    title: 'Dinamik Yönlendirme',
    detail: 'nfcpatch.link altyapısı üzerinden yeni baskı almadan uzaktan link güncelleme.',
  },
]

export default function HardwareGrid() {
  return (
    <>
      {/* Supported Destinations Grid (6 Platforms) */}
      <section
        id="desteklenen-baglantilar"
        className="scroll-mt-20 border-t border-black/[0.08] dark:border-white/[0.08] py-16 sm:py-24 px-4 sm:px-6"
      >
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Desteklenen Bağlantılar
            </p>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] leading-[1.12]">
              Altı farklı dijital hedef, tek fiziksel ürün standardı.
            </h2>
            <p className="text-sm sm:text-base text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
              Her ürün seçtiğiniz platform tasarımına özel hazırlanır ve yönetim
              paneli üzerinden dinamik olarak yönetilir.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {SUPPORTED_DESTINATIONS.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/[0.16] dark:hover:border-white/[0.16] p-6 flex flex-col justify-between gap-5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.badgeClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.07] text-[#5c5e66] dark:text-zinc-400 truncate">
                      {item.useCase}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base sm:text-lg font-semibold tracking-tight text-[#111114] dark:text-[#fafafa]">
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
        </div>
      </section>

      {/* Physical Product Quality & Visual Layer Breakdown */}
      <section
        id="urun-kalitesi"
        className="scroll-mt-20 border-t border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0d0d10] py-16 sm:py-24 px-4 sm:px-6"
      >
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Fiziksel Ürün Kalitesi
            </p>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] leading-[1.12]">
              Katmanlı pleksi yapı ve dinamik yönlendirme altyapısı.
            </h2>
            <p className="text-sm sm:text-base text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
              Standart ince kartvizitlerden farklı olarak masaüstü ve kasa önü
              kullanımına uygun 10 × 10 cm kare pleksi mimari.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 rounded-3xl bg-[#f7f7f9] dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5c5e66] dark:text-zinc-400">
                  Katman Kesiti
                </span>
                <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 tabular-nums">
                  10 × 10 cm · 3 mm
                </span>
              </div>

              <div className="space-y-3 py-1">
                {PRODUCT_LAYERS.map((layer, idx) => (
                  <div
                    key={layer.layer}
                    className={`rounded-2xl p-4 border transition-colors ${
                      idx === 0
                        ? 'bg-white/90 dark:bg-white/[0.08] border-black/[0.1] dark:border-white/[0.16]'
                        : idx === 1
                          ? 'bg-emerald-500/[0.07] border-emerald-500/25'
                          : idx === 2
                            ? 'bg-white dark:bg-[#18181b] border-black/[0.08] dark:border-white/[0.09]'
                            : 'bg-zinc-900 text-zinc-100 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                              idx === 3
                                ? 'bg-white/10 text-emerald-400'
                                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {layer.layer}
                          </span>
                          <h3
                            className={`text-sm font-semibold ${
                              idx === 3
                                ? 'text-white'
                                : 'text-[#111114] dark:text-[#fafafa]'
                            }`}
                          >
                            {layer.title}
                          </h3>
                        </div>
                        <p
                          className={`text-xs leading-relaxed ${
                            idx === 3
                              ? 'text-zinc-400'
                              : 'text-[#5c5e66] dark:text-zinc-400'
                          }`}
                        >
                          {layer.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {VERIFIED_SPECS.map((spec) => {
                const Icon = spec.icon
                return (
                  <div
                    key={spec.title}
                    className="rounded-2xl bg-[#f7f7f9] dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] p-5 space-y-2.5"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center text-emerald-500">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-[#111114] dark:text-[#fafafa]">
                      {spec.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
                      {spec.detail}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
