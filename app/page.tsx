import Link from 'next/link'
import {
  Wifi,
  QrCode,
  Star,
  Lock,
  MessageCircle,
  Smartphone,
  RefreshCw,
  Layers,
  ShieldCheck,
  Cpu,
  Check,
  Zap,
  BarChart3,
  MapPin,
  ArrowUpRight,
} from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

const WHATSAPP_BASE_URL =
  'https://wa.me/905070982901?text=Merhaba%2C%20NFCPATCH%20Google%20Yorum%20kartlar%C4%B1%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum.'

function getPackageWhatsAppUrl(packageName: string) {
  const text = `Merhaba, NFCPATCH "${packageName}" paketi için fiyat teklifi ve bilgi almak istiyorum.`
  return `https://wa.me/905070982901?text=${encodeURIComponent(text)}`
}

const STEPS = [
  {
    number: '01.',
    title: 'Dokundur veya Okut',
    description:
      'Müşteriniz telefonunu 10×10 cm pleksi standa yaklaştırır (NFC) veya üzerindeki yüksek kontrastlı QR kodu kamerasıyla okutur.',
    icon: Smartphone,
  },
  {
    number: '02.',
    title: 'Direkt 5 Yıldız Ekranı',
    description:
      'Uygulama indirmeden, arama yapmadan doğrudan işletmenizin Google Değerlendirme ve 5 yıldız bırakma ekranı açılır.',
    icon: Star,
    isStarStep: true,
  },
  {
    number: '03.',
    title: 'Anlık İstatistik & Kontrol',
    description:
      'Her standın okutma performansını panelden canlı izleyin; Google linkiniz değiştiğinde yeni kart bastırmadan anında güncelleyin.',
    icon: BarChart3,
  },
]

const PACKAGES = [
  {
    name: 'Kasa Önü Başlangıç',
    quantity: '1–3 Adet',
    subtitle: 'Tek nokta kasa önü, resepsiyon ve karşılama bankoları için ideal.',
    popular: false,
    features: [
      '1–3 adet 10×10 cm 3mm Şeffaf Pleksi stand',
      'Kaymaz EVA sünger taban',
      'NTAG213 NFC + Dinamik QR kod',
      'İşletme logonuzla özel tasarım',
      'Uzaktan link güncelleme desteği',
    ],
  },
  {
    name: 'Masa Paketi',
    quantity: '5–10 Adet',
    subtitle: 'Kafe, restoran, klinik ve kuaförlerde her masada yorum toplamak için.',
    popular: true,
    badge: 'En Çok Tercih Edilen',
    features: [
      '5–10 adet 10×10 cm 3mm Şeffaf Pleksi stand',
      'Kaymaz EVA sünger taban',
      'Metal masalar için Anti-Metal çip opsiyonu',
      'Doğrudan Google 5 Yıldız link optimizasyonu',
      'Ücretsiz kurumsal tasarım uyarlaması',
    ],
  },
  {
    name: 'Kurumsal / Çok Şubeli',
    quantity: '20+ Adet',
    subtitle: 'Zincir markalar, oteller ve çok şubeli işletmeler için toplu çözüm.',
    popular: false,
    features: [
      '20+ adet toplu üretim fiyat avantajı',
      'Şube bazlı ayrı NFC & QR yönlendirme',
      'Anti-Metal çip seçeneği dahil planlama',
      'Merkezi link ve şube yönetimi',
      'Öncelikli üretim ve kurumsal destek',
    ],
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#ffffff] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] flex flex-col selection:bg-emerald-500/20 selection:text-[#1d1d1f] dark:selection:text-[#fafafa] transition-colors duration-200">
      {/* 1. Frosted Glass Navbar */}
      <header className="sticky top-0 z-50 border-b border-black/[0.08] dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NFCPATCH"
              className="h-9 w-auto drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)]"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[13px] font-medium text-[#6e6e73] dark:text-zinc-400">
            <a
              href="#nasil-calisir"
              className="hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors"
            >
              Nasıl Çalışır
            </a>
            <a
              href="#donanim"
              className="hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors"
            >
              Donanım
            </a>
            <a
              href="#paketler"
              className="hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors"
            >
              Paketler
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />

            <Link
              href="/login"
              aria-label="Yönetim Paneli Girişi"
              title="Yönetim Paneli"
              className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-black/[0.08] dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors"
            >
              <Lock className="w-4 h-4" />
            </Link>

            <a
              href={WHATSAPP_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#10b981] hover:bg-[#059669] text-white font-medium px-4 py-2 text-xs sm:text-[13px] transition-all shadow-sm shadow-emerald-500/20"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Teklif</span>
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Centered Apple-Style Hero */}
        <section className="bg-[#ffffff] dark:bg-[#09090b] pt-14 sm:pt-24 pb-20 sm:pb-28 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa]">
              <Wifi className="w-3.5 h-3.5 text-[#10b981]" />
              <span>NTAG213 NFC + Dinamik QR</span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] leading-[1.06]">
              Masanızdaki her müşteriyi Google&apos;da{' '}
              <span className="text-[#10b981]">5 yıldıza</span> dönüştürün.
            </h1>

            <p className="text-base sm:text-xl text-[#6e6e73] dark:text-zinc-400 leading-relaxed max-w-2xl mx-auto font-normal">
              10×10 cm 3mm şeffaf pleksi masa standları ile müşterilerinizi tek
              dokunuşla doğrudan Google Değerlendirme ekranına ulaştırın.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <a
                href={WHATSAPP_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full bg-[#10b981] hover:bg-[#059669] text-white font-medium px-7 py-3.5 text-sm sm:text-base shadow-lg shadow-emerald-500/20 transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp&apos;tan Sipariş Ver</span>
              </a>

              <a
                href="#nasil-calisir"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#f5f5f7] dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-7 py-3.5 text-sm sm:text-base transition-colors"
              >
                <span>Nasıl Çalışır?</span>
              </a>
            </div>

            <div className="pt-1 flex items-center justify-center gap-2 text-xs text-[#6e6e73] dark:text-zinc-400">
              <div className="flex items-center gap-0.5 text-[#f59e0b]">
                <Star className="w-3.5 h-3.5 fill-[#f59e0b]" />
                <Star className="w-3.5 h-3.5 fill-[#f59e0b]" />
                <Star className="w-3.5 h-3.5 fill-[#f59e0b]" />
                <Star className="w-3.5 h-3.5 fill-[#f59e0b]" />
                <Star className="w-3.5 h-3.5 fill-[#f59e0b]" />
              </div>
              <span>Doğrudan Google İşletme Profili yorum ekranını açar</span>
            </div>
          </div>

          {/* Floating Hardware Stage */}
          <div className="max-w-4xl mx-auto mt-14 sm:mt-16">
            <div className="relative rounded-[36px] bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 px-6 py-10 sm:p-14 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.08)] dark:shadow-[0_32px_80px_-24px_rgba(0,0,0,0.6)] overflow-hidden">
              {/* Floating Spec Badge: Top Left (Desktop) */}
              <div className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-black/[0.08] dark:border-zinc-800 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.12)] text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] absolute top-10 left-10 z-20">
                <Zap className="w-3.5 h-3.5 text-[#10b981]" />
                <span>1 Saniyede Açılır</span>
              </div>

              {/* Floating Spec Badge: Top Right (Desktop) */}
              <div className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-black/[0.08] dark:border-zinc-800 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.12)] text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] absolute top-24 right-10 z-20">
                <Smartphone className="w-3.5 h-3.5 text-[#1d1d1f] dark:text-[#fafafa]" />
                <span>Uygulama Gerekmez</span>
              </div>

              {/* Floating Spec Badge: Bottom Left (Desktop) */}
              <div className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-black/[0.08] dark:border-zinc-800 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.12)] text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] absolute bottom-10 left-12 z-20">
                <RefreshCw className="w-3.5 h-3.5 text-[#10b981]" />
                <span>Uzaktan Güncellenir</span>
              </div>

              {/* Realistic 3mm Clear Acrylic Coaster Frame */}
              <div className="relative z-10 max-w-[300px] sm:max-w-[360px] mx-auto">
                <div className="relative p-3 sm:p-3.5 rounded-[30px] bg-gradient-to-br from-white via-white/80 to-white/60 dark:from-zinc-700/60 dark:via-zinc-800/50 dark:to-zinc-900/60 border border-black/[0.08] dark:border-white/15 shadow-[0_28px_60px_-16px_rgba(0,0,0,0.18),inset_0_1px_1px_rgba(255,255,255,1)] dark:shadow-[0_28px_60px_-16px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.2)]">
                  <div className="rounded-[22px] overflow-hidden bg-white border border-black/[0.05] dark:border-white/10 aspect-square">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/template-card.png"
                      alt="NFCPATCH 10×10 cm 3mm Şeffaf Pleksi Google Yorum Standı"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Mobile Spec Badges */}
              <div className="mt-8 flex md:hidden flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-xs font-medium text-[#1d1d1f] dark:text-[#fafafa] shadow-sm">
                  <Zap className="w-3.5 h-3.5 text-[#10b981]" />
                  1 Saniyede Açılır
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
        </section>

        {/* 3. Bento Grid — Hardware & Craftsmanship */}
        <section
          id="donanim"
          className="scroll-mt-20 border-t border-black/[0.08] dark:border-zinc-800 bg-[#ffffff] dark:bg-[#09090b] py-20 sm:py-28 px-4 sm:px-6"
        >
          <div className="max-w-6xl mx-auto">
            <div className="max-w-2xl mb-12 sm:mb-16">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#10b981] mb-3">
                Donanım ve Tasarım
              </p>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] leading-[1.1]">
                Masaüstü kullanım için mühendislik ve estetik.
              </h2>
              <p className="mt-4 text-base sm:text-lg text-[#6e6e73] dark:text-zinc-400 leading-relaxed">
                Yoğun kafe, restoran ve klinik ortamlarında yıllarca ilk günkü
                netliğini koruması için katmanlı olarak üretildi.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Bento Card 1 (Wide) */}
              <div className="md:col-span-7 rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 sm:p-10 flex flex-col justify-between min-h-[260px]">
                <div className="flex items-center justify-between gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 flex items-center justify-center shadow-sm">
                    <Layers className="w-5 h-5 text-[#10b981]" />
                  </div>
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                    Sıvı &amp; Çizilme Korumalı
                  </span>
                </div>
                <div className="mt-10">
                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa]">
                    10×10 cm 3mm Şeffaf Pleksi
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-base text-[#6e6e73] dark:text-zinc-400 leading-relaxed max-w-xl">
                    Baskı yüzeyi 3mm kalınlığında kristal netliğinde şeffaf
                    akrilik katman ile korunur. Su, kahve, temizlik spreyi ve
                    güneş ışığına karşı solmaz.
                  </p>
                </div>
              </div>

              {/* Bento Card 2 (Compact) */}
              <div className="md:col-span-5 rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 sm:p-10 flex flex-col justify-between min-h-[260px]">
                <div className="flex items-center justify-between gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 flex items-center justify-center shadow-sm">
                    <ShieldCheck className="w-5 h-5 text-[#10b981]" />
                  </div>
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                    Masa Dostu
                  </span>
                </div>
                <div className="mt-10">
                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa]">
                    Kaymaz EVA Sünger Taban
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-base text-[#6e6e73] dark:text-zinc-400 leading-relaxed">
                    Yüksek yoğunluklu siyah EVA taban ahşap, mermer ve cam
                    masalara sıkıca tutunur; yüzeyleri çizmez.
                  </p>
                </div>
              </div>

              {/* Bento Card 3 (Compact) */}
              <div className="md:col-span-5 rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 sm:p-10 flex flex-col justify-between min-h-[260px]">
                <div className="flex items-center justify-between gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 flex items-center justify-center shadow-sm">
                    <Cpu className="w-5 h-5 text-[#10b981]" />
                  </div>
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                    NTAG213 / On-Metal
                  </span>
                </div>
                <div className="mt-10">
                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa]">
                    Anti-Metal Çip Teknolojisi
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-base text-[#6e6e73] dark:text-zinc-400 leading-relaxed">
                    Standart masalar için NTAG213, paslanmaz çelik veya metal
                    yüzeyler için sinyal kaybını önleyen Anti-Metal çip
                    seçeneği.
                  </p>
                </div>
              </div>

              {/* Bento Card 4 (Wide) */}
              <div className="md:col-span-7 rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 sm:p-10 flex flex-col justify-between min-h-[260px]">
                <div className="flex items-center justify-between gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 flex items-center justify-center shadow-sm">
                    <QrCode className="w-5 h-5 text-[#10b981]" />
                  </div>
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                    Bulut Yönetim
                  </span>
                </div>
                <div className="mt-10">
                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa]">
                    Ömür Boyu Dinamik Yönlendirme
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-base text-[#6e6e73] dark:text-zinc-400 leading-relaxed max-w-xl">
                    Google Haritalar linkiniz değişse bile yeni stand
                    bastırmanıza gerek kalmaz. Yönetim panelinden hedef URL&apos;yi
                    saniyeler içinde güncelleyin.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. 3-Step Flow */}
        <section
          id="nasil-calisir"
          className="scroll-mt-20 border-t border-black/[0.08] dark:border-zinc-800 bg-[#ffffff] dark:bg-[#09090b] py-20 sm:py-28 px-4 sm:px-6"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#10b981] mb-3">
                Süreç
              </p>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] leading-[1.1]">
                3 Adımda Kusursuz Deneyim
              </h2>
              <p className="mt-4 text-base sm:text-lg text-[#6e6e73] dark:text-zinc-400">
                Müşteriniz için zahmetsiz, işletmeniz için ölçülebilir sonuçlar.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {STEPS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.number}
                    className="rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-8">
                        <span className="text-sm font-mono font-semibold text-[#10b981]">
                          {item.number}
                        </span>
                        <div className="w-10 h-10 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 flex items-center justify-center shadow-sm">
                          <Icon
                            className={`w-5 h-5 ${
                              item.isStarStep
                                ? 'text-[#f59e0b] fill-[#f59e0b]'
                                : 'text-[#1d1d1f] dark:text-[#fafafa]'
                            }`}
                          />
                        </div>
                      </div>
                      <h3 className="text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa]">
                        {item.number} {item.title}
                      </h3>
                      <p className="mt-3 text-sm sm:text-base text-[#6e6e73] dark:text-zinc-400 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 5. Minimalist Packages */}
        <section
          id="paketler"
          className="scroll-mt-20 border-t border-black/[0.08] dark:border-zinc-800 bg-[#f5f5f7] dark:bg-[#09090b] py-20 sm:py-28 px-4 sm:px-6"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#10b981] mb-3">
                Paketler
              </p>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] leading-[1.1]">
                İşletmenize Uygun Paketler
              </h2>
              <p className="mt-4 text-base sm:text-lg text-[#6e6e73] dark:text-zinc-400">
                İhtiyacınız olan adedi seçin, logonuzla hazırlayıp kargolayalım.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {PACKAGES.map((pkg) => (
                <div
                  key={pkg.name}
                  className={`rounded-3xl bg-white dark:bg-[#18181b] p-8 flex flex-col justify-between transition-shadow ${
                    pkg.popular
                      ? 'border border-[#10b981]/40 ring-1 ring-[#10b981]/20 shadow-[0_24px_60px_-20px_rgba(16,185,129,0.2)]'
                      : 'border border-black/[0.08] dark:border-zinc-800 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.06)] dark:shadow-none'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4 min-h-[26px]">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400">
                        {pkg.quantity}
                      </span>
                      {pkg.popular && pkg.badge && (
                        <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-[#10b981] border border-emerald-200 dark:border-emerald-500/25">
                          {pkg.badge}
                        </span>
                      )}
                    </div>

                    <h3 className="text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa]">
                      {pkg.name}
                    </h3>
                    <p className="mt-2 text-sm text-[#6e6e73] dark:text-zinc-400 leading-relaxed">
                      {pkg.subtitle}
                    </p>

                    <div className="my-7 border-t border-black/[0.08] dark:border-zinc-800" />

                    <ul className="space-y-3.5">
                      {pkg.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2.5 text-sm text-[#1d1d1f] dark:text-zinc-200"
                        >
                          <Check className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 pt-2">
                    <a
                      href={getPackageWhatsAppUrl(`${pkg.name} (${pkg.quantity})`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-medium transition-all ${
                        pkg.popular
                          ? 'bg-[#10b981] hover:bg-[#059669] text-white shadow-md shadow-emerald-500/20'
                          : 'bg-[#f5f5f7] dark:bg-zinc-900 hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp&apos;tan Teklif Al</span>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 6. Minimal Apple-Style Footer */}
      <footer className="border-t border-black/[0.08] dark:border-zinc-800 bg-[#ffffff] dark:bg-[#09090b] py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6e6e73] dark:text-zinc-400">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <span className="font-medium text-[#1d1d1f] dark:text-[#fafafa]">
              © 2026 NFCPATCH
            </span>
            <span className="hidden sm:inline text-black/20 dark:text-zinc-700">•</span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#10b981]" />
              İzmir / Türkiye — Tüm Türkiye&apos;ye Hızlı Teslimat
            </span>
          </div>

          <div className="flex items-center gap-5">
            <a
              href={WHATSAPP_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#10b981]" />
              <span>WhatsApp</span>
            </a>
            <span className="text-black/20 dark:text-zinc-700">|</span>
            <Link
              href="/login"
              className="hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors"
            >
              Yönetim Paneli
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
