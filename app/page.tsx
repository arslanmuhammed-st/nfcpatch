import Link from 'next/link'
import {
  Wifi,
  QrCode,
  Star,
  Lock,
  MessageCircle,
  Smartphone,
  Layers,
  ShieldCheck,
  Cpu,
  Check,
  BarChart3,
  MapPin,
  ArrowUpRight,
  Landmark,
  ShoppingBag,
  Sparkles,
} from 'lucide-react'
import { InstagramIcon } from '@/components/icons/InstagramIcon'
import ThemeToggle from '@/components/ThemeToggle'
import HeroCoasterShowcase from '@/components/HeroCoasterShowcase'

const WHATSAPP_BASE_URL =
  'https://wa.me/905070982901?text=Merhaba%2C%20NFCPATCH%20ak%C4%B1ll%C4%B1%20NFC%20%26%20QR%20kartlar%C4%B1%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum.'

function getPackageWhatsAppUrl(packageName: string) {
  const text = `Merhaba, NFCPATCH "${packageName}" paketi için fiyat teklifi ve bilgi almak istiyorum.`
  return `https://wa.me/905070982901?text=${encodeURIComponent(text)}`
}

const CARD_SOLUTIONS = [
  {
    title: 'Google Yorum',
    subtitle: 'Doğrudan 5 yıldız ekranı',
    description:
      'Müşterileriniz arama yapmadan tek dokunuşla Google İşletme Profili yorum ekranına ulaşır.',
    icon: Star,
    badgeClass:
      'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200/80 dark:border-blue-500/25',
  },
  {
    title: 'Instagram',
    subtitle: 'Anında takipçi kazanımı',
    description:
      'Masadaki veya kasadaki müşterilerinizi doğrudan Instagram profilinize yönlendirin.',
    icon: InstagramIcon as unknown as typeof Star,
    badgeClass:
      'bg-pink-50 dark:bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-200/80 dark:border-pink-500/25',
  },
  {
    title: 'WhatsApp',
    subtitle: 'Hazır mesajlı hızlı sohbet',
    description:
      'Numara kaydetmeden tek dokunuşla işletmenizin WhatsApp hattına hazır mesajla ulaşım.',
    icon: MessageCircle,
    badgeClass:
      'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/25',
  },
  {
    title: 'IBAN Hızlı Ödeme',
    subtitle: 'Tek tıkla hatasız kopyalama',
    description:
      'Banka adı, alıcı ünvanı ve 4’lü gruplanmış TR IBAN ekranı ile saniyeler içinde kopyalama.',
    icon: Landmark,
    badgeClass:
      'bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-200/80 dark:border-teal-500/25',
  },
  {
    title: 'Sahibinden Mağaza',
    subtitle: 'Galeri & emlak ilan vitrini',
    description:
      'Oto galeri, emlak ofisi ve mağazalar için doğrudan Sahibinden ilan sayfanızı açar.',
    icon: ShoppingBag,
    badgeClass:
      'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-300/80 dark:border-amber-500/25',
  },
  {
    title: 'Çoklu Link Kartı',
    subtitle: 'Hepsi tek mobil ekranda',
    description:
      'Google Yorum, Instagram, WhatsApp, Sahibinden ve kopyalanabilir IBAN tek şık sayfada.',
    icon: Sparkles,
    badgeClass:
      'bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-200/80 dark:border-violet-500/25',
  },
]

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
    title: 'Anında Aksiyon Ekranı',
    description:
      'Kart türüne göre uygulama indirmeden doğrudan Google Yorum, Instagram, WhatsApp, Sahibinden veya tek tıkla kopyalanabilir IBAN kartı açılır.',
    icon: Star,
    isStarStep: true,
  },
  {
    number: '03.',
    title: 'Canlı Müşteri Paneli',
    description:
      'Size özel şifresiz performans panelinden QR & NFC okutmalarını canlı takip edin; hedef link veya IBAN değiştiğinde yeni kart bastırmadan güncelleyin.',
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
      'İstediğiniz kart türü (Google, Instagram, WhatsApp, IBAN, Sahibinden)',
      'Kaymaz EVA sünger taban + NTAG213 NFC & Dinamik QR',
      'İşletme logonuzla özel tasarım',
      'Canlı şifresiz müşteri performans paneli',
    ],
  },
  {
    name: 'Karma İşletme Paketi',
    quantity: '5–10 Adet',
    subtitle: 'Kafe, restoran, klinik, kuaför ve mağazalarda çok kanallı etkileşim.',
    popular: true,
    badge: 'En Çok Tercih Edilen',
    features: [
      '5–10 adet karma akıllı stand (Yorum + Instagram + IBAN + Çoklu)',
      'Kaymaz EVA sünger taban & çizilmez 3mm akrilik',
      'Metal masalar için Anti-Metal çip opsiyonu',
      'Ömür boyu uzaktan link & IBAN güncelleme',
      'Ücretsiz kurumsal tasarım uyarlaması',
    ],
  },
  {
    name: 'Kurumsal / Çok Şubeli',
    quantity: '20+ Adet',
    subtitle: 'Zincir markalar, oto galeriler, oteller ve çok şubeli işletmeler için.',
    popular: false,
    features: [
      '20+ adet toplu üretim fiyat avantajı',
      'Şube ve kart türü bazlı ayrı NFC & QR analitiği',
      'Anti-Metal çip seçeneği dahil planlama',
      'Merkezi link, IBAN ve şube yönetimi',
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
              src="/logo-light.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain hidden dark:block"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[13px] font-medium text-[#6e6e73] dark:text-zinc-400">
            <a
              href="#kart-turleri"
              className="hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors"
            >
              Kart Türleri
            </a>
            <a
              href="#donanim"
              className="hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors"
            >
              Donanım
            </a>
            <a
              href="#nasil-calisir"
              className="hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors"
            >
              Nasıl Çalışır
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
              <span>5+ Akıllı Kart Türü · NTAG213 NFC + Dinamik QR</span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] leading-[1.06]">
              Tek dokunuşla yorum, takipçi ve{' '}
              <span className="text-[#10b981]">hızlı ödeme.</span>
            </h1>

            <p className="text-base sm:text-xl text-[#6e6e73] dark:text-zinc-400 leading-relaxed max-w-2xl mx-auto font-normal">
              Google Yorum, Instagram, WhatsApp, IBAN Hızlı Ödeme, Sahibinden Mağaza ve Çoklu Link standları — 10×10 cm 3mm şeffaf pleksi tasarımla işletmenizin her noktasında.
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
                href="#cozumler"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#f5f5f7] dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-7 py-3.5 text-sm sm:text-base transition-colors"
              >
                <span>5+ Kart Türünü İncele</span>
              </a>
            </div>
          </div>

          {/* Interactive 5-Template Floating Coaster Stage */}
          <HeroCoasterShowcase />

          {/* Crisp Trust Bar */}
          <div className="max-w-4xl mx-auto mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-[13px] font-medium tracking-tight text-[#6e6e73] dark:text-zinc-400 tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#1d1d1f] dark:text-zinc-200">
              <Check className="w-3.5 h-3.5 text-[#10b981]" />
              Aylık Ücret Yok
            </span>
            <span className="text-black/20 dark:text-zinc-700" aria-hidden="true">
              •
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#1d1d1f] dark:text-zinc-200">
              <Layers className="w-3.5 h-3.5 text-[#10b981]" />
              3mm Lazer Kesim Pleksi
            </span>
            <span className="text-black/20 dark:text-zinc-700" aria-hidden="true">
              •
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#1d1d1f] dark:text-zinc-200">
              <Cpu className="w-3.5 h-3.5 text-[#10b981]" />
              NTAG213 Çip
            </span>
          </div>
        </section>

        {/* 2.5 Multi-Card Solutions Showcase */}
        <section
          id="cozumler"
          className="scroll-mt-20 border-t border-black/[0.08] dark:border-zinc-800 bg-[#f5f5f7] dark:bg-[#09090b] py-20 sm:py-28 px-4 sm:px-6"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#10b981] mb-3">
                NFCPATCH v2 Çoklu Kart Platformu
              </p>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] leading-[1.1]">
                Her ihtiyacınız için özel akıllı stand.
              </h2>
              <p className="mt-4 text-base sm:text-lg text-[#6e6e73] dark:text-zinc-400">
                Tek bir platformdan tüm fiziksel temas noktalarınızı yönetin, canlı istatistikleri izleyin.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {CARD_SOLUTIONS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="rounded-3xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-7 flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-black/[0.15] dark:hover:border-zinc-700 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${item.badgeClass}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#f5f5f7] dark:bg-zinc-900 border border-black/[0.06] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                        {item.subtitle}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#6e6e73] dark:text-zinc-400 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                )
              })}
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
                Yoğun kafe, restoran, galeri ve klinik ortamlarında yıllarca ilk günkü
                netliğini koruması için katmanlı olarak üretildi.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Bento Card 1 */}
              <div className="md:col-span-7 rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 sm:p-10 flex flex-col justify-between min-h-[260px] transition-all duration-500 hover:-translate-y-0.5 hover:border-black/[0.14] dark:hover:border-zinc-700 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.12)] dark:hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 ring-1 ring-inset ring-white/70 dark:ring-white/5 flex items-center justify-center shadow-sm">
                    <Layers className="w-5 h-5 text-[#10b981]" />
                  </div>
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                    Sıvı &amp; Çizilme Korumalı
                  </span>
                </div>
                <div className="mt-10">
                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] tabular-nums">
                    10×10 cm 3mm Şeffaf Pleksi
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-base text-[#6e6e73] dark:text-zinc-400 leading-relaxed max-w-xl">
                    Baskı yüzeyi 3mm kalınlığında kristal netliğinde şeffaf
                    akrilik katman ile korunur. Su, kahve, temizlik spreyi ve
                    güneş ışığına karşı solmaz.
                  </p>
                </div>
              </div>

              {/* Bento Card 2 */}
              <div className="md:col-span-5 rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 sm:p-10 flex flex-col justify-between min-h-[260px] transition-all duration-500 hover:-translate-y-0.5 hover:border-black/[0.14] dark:hover:border-zinc-700 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.12)] dark:hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 ring-1 ring-inset ring-white/70 dark:ring-white/5 flex items-center justify-center shadow-sm">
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

              {/* Bento Card 3 */}
              <div className="md:col-span-5 rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 sm:p-10 flex flex-col justify-between min-h-[260px] transition-all duration-500 hover:-translate-y-0.5 hover:border-black/[0.14] dark:hover:border-zinc-700 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.12)] dark:hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 ring-1 ring-inset ring-white/70 dark:ring-white/5 flex items-center justify-center shadow-sm">
                    <Cpu className="w-5 h-5 text-[#10b981]" />
                  </div>
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400 tabular-nums">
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

              {/* Bento Card 4 */}
              <div className="md:col-span-7 rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 sm:p-10 flex flex-col justify-between min-h-[260px] transition-all duration-500 hover:-translate-y-0.5 hover:border-black/[0.14] dark:hover:border-zinc-700 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.12)] dark:hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 ring-1 ring-inset ring-white/70 dark:ring-white/5 flex items-center justify-center shadow-sm">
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
                    Google linkiniz, Instagram kullanıcı adınız veya IBAN bilginiz değişse bile yeni stand bastırmanıza gerek kalmaz. Saniyeler içinde uzaktan güncellenir.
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
                    className="rounded-3xl bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-8 flex flex-col justify-between transition-all duration-500 hover:-translate-y-0.5 hover:border-black/[0.14] dark:hover:border-zinc-700 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.12)] dark:hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,0.6)]"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-8">
                        <span className="text-sm font-mono font-semibold text-[#10b981] tabular-nums">
                          {item.number}
                        </span>
                        <div className="w-10 h-10 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 ring-1 ring-inset ring-white/70 dark:ring-white/5 flex items-center justify-center shadow-sm">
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
                İhtiyacınız olan kart türlerini ve adedi seçin, logonuzla hazırlayıp kargolayalım.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {PACKAGES.map((pkg) => (
                <div
                  key={pkg.name}
                  className={`rounded-3xl bg-white dark:bg-[#18181b] p-8 flex flex-col justify-between transition-all duration-500 hover:-translate-y-0.5 ${
                    pkg.popular
                      ? 'border border-[#10b981]/40 ring-1 ring-[#10b981]/20 shadow-[0_24px_60px_-20px_rgba(16,185,129,0.2)] hover:shadow-[0_28px_64px_-18px_rgba(16,185,129,0.28)]'
                      : 'border border-black/[0.08] dark:border-zinc-800 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.06)] dark:shadow-none hover:border-black/[0.14] dark:hover:border-zinc-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4 min-h-[26px]">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400 tabular-nums">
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
          <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-4 text-center sm:text-left">
            <Link href="/" className="flex items-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-light.png"
                alt="NFCPATCH"
                className="h-9 w-auto object-contain block dark:hidden"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="NFCPATCH"
                className="h-9 w-auto object-contain hidden dark:block"
              />
            </Link>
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
