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
  MapPin,
  ArrowUpRight,
  Landmark,
  ShoppingBag,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Utensils,
  Scissors,
  Store,
  Building,
  Briefcase,
  Maximize2,
  Info,
} from 'lucide-react'
import { InstagramIcon } from '@/components/icons/InstagramIcon'
import ThemeToggle from '@/components/ThemeToggle'
import HeroCoasterShowcase from '@/components/HeroCoasterShowcase'
import FaqAccordion from '@/components/FaqAccordion'

const WHATSAPP_BASE_URL =
  'https://wa.me/905070982901?text=Merhaba%2C%20NFCPATCH%20ak%C4%B1ll%C4%B1%20NFC%20%26%20QR%20kartlar%C4%B1%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum.'

function getPackageWhatsAppUrl(packageName: string) {
  const text = `Merhaba, NFCPATCH "${packageName}" paketi için fiyat teklifi ve bilgi almak istiyorum.`
  return `https://wa.me/905070982901?text=${encodeURIComponent(text)}`
}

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

const USE_CASES = [
  {
    icon: Utensils,
    title: 'Restoran & Kafe',
    scenario:
      'Masa üstünde Google yorum toplama, Instagram hesabı paylaşımı ve kasa önünde hızlı IBAN erişimi.',
  },
  {
    icon: Scissors,
    title: 'Kuaför & Güzellik Salonu',
    scenario:
      'İşlem sonrası resepsiyon bankosunda memnuniyet yorumu, Instagram portfolyosu ve WhatsApp randevu hattı.',
  },
  {
    icon: Store,
    title: 'Perakende Mağaza',
    scenario:
      'Ödeme noktasında hızlı IBAN paylaşımı, mağaza sosyal medya hesabı ve Google değerlendirme yönlendirmesi.',
  },
  {
    icon: Building,
    title: 'Otel & Konaklama',
    scenario:
      'Resepsiyon ve ortak alanlarda misafir yorum bağlantısı, WhatsApp concierge hattı ve çoklu bilgi bağlantıları.',
  },
  {
    icon: Briefcase,
    title: 'Hizmet İşletmeleri',
    scenario:
      'Oto galeriler, emlak ofisleri, klinikler ve atölyeler için Sahibinden vitrini, IBAN ve çoklu link çözümleri.',
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#f7f7f9] dark:bg-[#09090b] text-[#111114] dark:text-[#fafafa] flex flex-col transition-colors duration-200">
      {/* 1. Clean Frosted Navbar */}
      <header className="sticky top-0 z-40 border-b border-black/[0.08] dark:border-white/[0.08] bg-white/85 dark:bg-[#09090b]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-light.png"
              alt="NFCPATCH"
              className="h-8 w-auto object-contain block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NFCPATCH"
              className="h-8 w-auto object-contain hidden dark:block"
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
              href="/login"
              aria-label="Yönetim Paneli Girişi"
              title="Yönetim Paneli"
              className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#111114] hover:bg-black/[0.04] dark:hover:bg-[#18181b] text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
            >
              <Lock className="w-4 h-4" />
            </Link>

            <a
              href={WHATSAPP_BASE_URL}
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

      <main className="flex-1">
        {/* 2. Two-Column Product-Focused Hero Section */}
        <section className="pt-10 sm:pt-16 lg:pt-20 pb-16 sm:pb-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Messaging & Clear CTAs */}
            <div className="lg:col-span-6 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <Wifi className="w-3.5 h-3.5 shrink-0" />
                <span>İşletmeler için 10 × 10 cm NFC + QR Ürün</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] leading-[1.08]">
                Tek Dokunuşla Yorum, Takip ve Hızlı Erişim
              </h1>

              <p className="text-base sm:text-lg text-[#5c5e66] dark:text-zinc-400 leading-relaxed max-w-xl">
                Tek bir NFC + QR ürünü ile müşterilerinizi işletmenizin Google
                yorumlarına, sosyal medya profillerine ve diğer dijital
                bağlantılarına zahmetsizce ulaştırın.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <a
                  href={WHATSAPP_BASE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-6 py-3.5 text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp&apos;tan Teklif Al</span>
                </a>

                <a
                  href="#nasil-calisir"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white dark:bg-[#111114] hover:bg-black/[0.04] dark:hover:bg-[#18181b] text-[#111114] dark:text-[#fafafa] border border-black/[0.09] dark:border-white/[0.1] font-medium px-6 py-3.5 text-sm transition-colors"
                >
                  <span>Nasıl Çalışır?</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              {/* Verified Key Physical Specs Row */}
              <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.08] grid grid-cols-3 gap-3 max-w-lg">
                <div>
                  <p className="text-xs font-mono font-semibold text-[#111114] dark:text-[#fafafa] tabular-nums">
                    10 × 10 cm
                  </p>
                  <p className="text-[11px] text-[#5c5e66] dark:text-zinc-500 mt-0.5">
                    3 mm Şeffaf Pleksi
                  </p>
                </div>
                <div>
                  <p className="text-xs font-mono font-semibold text-[#111114] dark:text-[#fafafa]">
                    NFC + QR
                  </p>
                  <p className="text-[11px] text-[#5c5e66] dark:text-zinc-500 mt-0.5">
                    NTAG213 &amp; Baskılı QR
                  </p>
                </div>
                <div>
                  <p className="text-xs font-mono font-semibold text-[#111114] dark:text-[#fafafa]">
                    Dinamik Link
                  </p>
                  <p className="text-[11px] text-[#5c5e66] dark:text-zinc-500 mt-0.5">
                    Uzaktan Güncelleme
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Prominent 10×10 cm Square Product Stage */}
            <div className="lg:col-span-6">
              <HeroCoasterShowcase />
            </div>
          </div>
        </section>

        {/* 3. How It Works (3 Clear Steps) */}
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

            {/* Honest NFC Device Compatibility & QR Fallback Note */}
            <div className="rounded-2xl bg-black/[0.025] dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] px-4 sm:px-5 py-3.5 flex items-start gap-3 text-xs sm:text-[13px] text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
              <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <p>
                <strong className="font-medium text-[#111114] dark:text-zinc-200">
                  Cihaz uyumluluğu notu:
                </strong>{' '}
                NFC okuma deneyimi telefon modeline, NFC ayarının açık olmasına
                ve cihazın onay bildirimine göre değişebilir. NFC desteklemeyen
                veya kapalı cihazlar için ürün üzerindeki yüksek kontrastlı QR
                kod tüm akıllı telefon kameralarıyla evrensel olarak çalışır.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Supported Destinations Grid (6 Platforms) */}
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
                Her ürün seçtiğiniz platform tasarımına özel hazırlanır ve
                yönetim paneli üzerinden dinamik olarak yönetilir.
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

        {/* 5. Physical Product Quality & Visual Layer Breakdown */}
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
                Standart ince kartvizitlerden farklı olarak masaüstü ve kasa
                önü kullanımına uygun 10 × 10 cm kare pleksi mimari.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left (5 cols): Technical 4-Layer Architectural Breakdown Visual */}
              <div className="lg:col-span-5 rounded-3xl bg-[#f7f7f9] dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5c5e66] dark:text-zinc-400">
                    Katman Kesiti
                  </span>
                  <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 tabular-nums">
                    10 × 10 cm · 3 mm
                  </span>
                </div>

                {/* Exploded Visual Layer Stack */}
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

              {/* Right (7 cols): Verified 7-Spec Grid */}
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

        {/* 6. Packages (Exact Preserved Structure & WhatsApp Quote CTAs) */}
        <section
          id="paketler"
          className="scroll-mt-20 border-t border-black/[0.08] dark:border-white/[0.08] py-16 sm:py-24 px-4 sm:px-6"
        >
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                Paketler
              </p>
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] leading-[1.12]">
                İşletmenize Uygun Paketler
              </h2>
              <p className="text-sm sm:text-base text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
                İhtiyacınız olan kart türlerini ve adedi belirleyin, WhatsApp
                üzerinden işletmenize özel teklif alın.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
              {PACKAGES.map((pkg) => (
                <div
                  key={pkg.name}
                  className={`rounded-3xl bg-white dark:bg-[#111114] p-7 flex flex-col justify-between transition-colors ${
                    pkg.popular
                      ? 'border-2 border-emerald-500/60 ring-1 ring-emerald-500/15'
                      : 'border border-black/[0.08] dark:border-white/[0.08]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4 min-h-[26px]">
                      <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#5c5e66] dark:text-zinc-400 tabular-nums">
                        {pkg.quantity}
                      </span>
                      {pkg.popular && pkg.badge && (
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                          {pkg.badge}
                        </span>
                      )}
                    </div>

                    <h3 className="text-xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa]">
                      {pkg.name}
                    </h3>
                    <p className="mt-2 text-sm text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
                      {pkg.subtitle}
                    </p>

                    <div className="my-6 border-t border-black/[0.08] dark:border-white/[0.08]" />

                    <ul className="space-y-3">
                      {pkg.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2.5 text-sm text-[#111114] dark:text-zinc-200 leading-snug"
                        >
                          <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 pt-2">
                    <a
                      href={getPackageWhatsAppUrl(
                        `${pkg.name} (${pkg.quantity})`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
                        pkg.popular
                          ? 'bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950'
                          : 'bg-black/[0.04] dark:bg-[#18181b] hover:bg-black/[0.08] dark:hover:bg-white/[0.08] text-[#111114] dark:text-[#fafafa] border border-black/[0.09] dark:border-white/[0.09]'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp&apos;tan Teklif Al</span>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Industry Use Cases (Usage Scenarios) */}
        <section
          id="kullanim-alanlari"
          className="scroll-mt-20 border-t border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0d0d10] py-16 sm:py-24 px-4 sm:px-6"
        >
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                Kullanım Senaryoları
              </p>
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] leading-[1.12]">
                Farklı sektörler için pratik kullanım alanları.
              </h2>
              <p className="text-sm sm:text-base text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
                Müşterilerle yüz yüze temas kurulan her noktada dijital
                bağlantılarınızı fiziksel alana taşıyın.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {USE_CASES.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-[#f7f7f9] dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] p-5 space-y-3"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center text-emerald-500">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-[#111114] dark:text-[#fafafa]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
                      {item.scenario}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 8. FAQ Accordion */}
        <section
          id="sss"
          className="scroll-mt-20 border-t border-black/[0.08] dark:border-white/[0.08] py-16 sm:py-24 px-4 sm:px-6"
        >
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                Sıkça Sorulan Sorular
              </p>
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] leading-[1.12]">
                Merak Edilenler
              </h2>
            </div>

            <FaqAccordion />
          </div>
        </section>

        {/* 9. Final WhatsApp Contact CTA */}
        <section className="border-t border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0d0d10] py-16 sm:py-20 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto rounded-3xl bg-[#f7f7f9] dark:bg-[#111114] border border-black/[0.09] dark:border-white/[0.09] p-8 sm:p-12 text-center space-y-5">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa]">
              İşletmeniz için NFCPATCH hazırlayalım.
            </h2>
            <p className="text-sm sm:text-base text-[#5c5e66] dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
              İhtiyacınız olan kart türlerini ve adet bilgisini paylaşın;
              WhatsApp üzerinden hızlıca fiyat teklifi ve tasarım planı
              oluşturalım.
            </p>
            <div className="pt-1">
              <a
                href={WHATSAPP_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-7 py-3.5 text-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp&apos;tan Teklif Al</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Clean Footer (Working Links Only) */}
      <footer className="border-t border-black/[0.08] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#09090b] py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-[#5c5e66] dark:text-zinc-400">
          <div className="space-y-2.5 max-w-sm">
            <Link href="/" className="inline-flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-light.png"
                alt="NFCPATCH"
                className="h-8 w-auto object-contain block dark:hidden"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="NFCPATCH"
                className="h-8 w-auto object-contain hidden dark:block"
              />
            </Link>
            <p className="text-xs text-[#5c5e66] dark:text-zinc-500 leading-relaxed">
              İşletmeler için 10 × 10 cm 3 mm şeffaf pleksi akıllı NFC +
              dinamik QR çözümleri.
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
              href={WHATSAPP_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <Link
              href="/login"
              className="hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
            >
              Yönetim Paneli
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
