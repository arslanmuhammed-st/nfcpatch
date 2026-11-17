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
  CheckCircle2,
  ArrowDown,
  MapPin,
  Sparkles,
} from 'lucide-react'

const WHATSAPP_BASE_URL =
  'https://wa.me/905070982901?text=Merhaba%2C%20NFCPATCH%20Google%20Yorum%20kartlar%C4%B1%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum.'

function getPackageWhatsAppUrl(packageName: string) {
  const text = `Merhaba, NFCPATCH "${packageName}" paketi için fiyat teklifi ve bilgi almak istiyorum.`
  return `https://wa.me/905070982901?text=${encodeURIComponent(text)}`
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Dokundur veya Okut',
    description:
      'Müşteriniz akıllı telefonunu 10×10 cm standa yaklaştırır (NFC) veya üzerindeki yüksek kontrastlı QR kodu kamerasıyla okutur.',
    icon: Smartphone,
  },
  {
    step: '02',
    title: 'Direkt 5 Yıldız Ekranı',
    description:
      'Uygulama indirmeden, arama yapmadan doğrudan işletmenizin Google Değerlendirme ve 5 yıldız bırakma ekranı açılır.',
    icon: Star,
  },
  {
    step: '03',
    title: 'Uzaktan Güncellenebilir',
    description:
      'Google Haritalar linkiniz değişse bile yeni kart bastırmanız gerekmez. Yönetim altyapısından yönlendirme hedefi anında güncellenir.',
    icon: RefreshCw,
  },
]

const BUILD_QUALITY_FEATURES = [
  {
    title: '10x10 cm 3mm Şeffaf Pleksi Koruma',
    description:
      'Baskı yüzeyi 3mm kalınlığında kristal netliğinde şeffaf akrilik (pleksi) katman ile korunur. Su, kahve, temizlik spreyi ve güneş ışığına karşı solmaz.',
    badge: 'Sıvı & Çizilme Korumalı',
    icon: Layers,
  },
  {
    title: 'Kaymaz EVA Sünger Taban',
    description:
      'Yüksek yoğunluklu siyah EVA sünger alt taban, ahşap, mermer, cam ve laminat masalara sıkıca tutunur; yüzeyleri çizmez ve ses yapmaz.',
    badge: 'Masa Dostu Taban',
    icon: ShieldCheck,
  },
  {
    title: 'Anti-Metal Çip Seçeneği',
    description:
      'Standart masalar için NTAG213 çipin yanı sıra, paslanmaz çelik veya metal yüzeyli masalarda sinyal kaybını önleyen özel Anti-Metal çip seçeneği sunulur.',
    badge: 'NTAG213 / On-Metal',
    icon: Cpu,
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
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* 1. Sticky Glass Navbar */}
      <header className="sticky top-0 z-50 border-b border-zinc-800/80 bg-[#09090b]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/20 transition-colors">
              <Wifi className="w-5 h-5" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-lg tracking-tight text-white">
                NFCPATCH
              </span>
              <span className="hidden sm:inline-block text-[11px] font-medium text-emerald-400/90 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-md">
                B2B
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            <a
              href="#nasil-calisir"
              className="hover:text-white transition-colors"
            >
              Nasıl Çalışır
            </a>
            <a
              href="#urun-ozellikleri"
              className="hover:text-white transition-colors"
            >
              Ürün Özellikleri
            </a>
            <a
              href="#paketler"
              className="hover:text-white transition-colors"
            >
              Paketler
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={WHATSAPP_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm transition-all shadow-lg shadow-emerald-500/15"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Teklif</span>
            </a>

            <Link
              href="/login"
              aria-label="Yönetim Paneli Girişi"
              title="Yönetim Paneli"
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              <Lock className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. 2-Column Hero Section */}
        <section className="relative overflow-hidden border-b border-zinc-800/60">
          {/* Subtle ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 w-[520px] h-[520px] rounded-full bg-emerald-500/10 blur-[120px]"
          />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Column: Copy & Benefits */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-300">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>NTAG213 NFC + Dinamik QR Masa Standı</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                Masanızdaki Her Müşteriyi Google&apos;da{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                  5 Yıldıza
                </span>{' '}
                Dönüştürün
              </h1>

              <p className="text-zinc-400 text-base sm:text-lg leading-relaxed max-w-xl">
                NFCPATCH 10×10 cm akrilik masa standları, müşterilerinizi tek dokunuşla
                işletmenizin Google Değerlendirme ekranına ulaştırır. Karmaşık adımları
                ortadan kaldırın, gerçek müşteri yorumlarınızı hızla artırın.
              </p>

              <ul className="space-y-3 pt-1">
                <li className="flex items-start gap-3 text-sm sm:text-base text-zinc-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white font-medium">Uygulama gerektirmez:</strong>{' '}
                    Tüm iOS ve Android cihazlarla saniyeler içinde çalışır.
                  </span>
                </li>
                <li className="flex items-start gap-3 text-sm sm:text-base text-zinc-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white font-medium">Çift yönlendirme:</strong>{' '}
                    NFC çip ile temassız dokunuş veya kamera ile anında QR okutma.
                  </span>
                </li>
                <li className="flex items-start gap-3 text-sm sm:text-base text-zinc-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white font-medium">Uzaktan güncellenebilir:</strong>{' '}
                    Hedef link değiştiğinde standı değiştirmeden panelden güncelleyin.
                  </span>
                </li>
              </ul>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <a
                  href={WHATSAPP_BASE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold px-6 py-3.5 rounded-xl text-sm sm:text-base transition-all shadow-lg shadow-emerald-500/20"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>WhatsApp ile Bilgi Al</span>
                </a>

                <a
                  href="#paketler"
                  className="inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 font-medium px-6 py-3.5 rounded-xl text-sm sm:text-base transition-colors"
                >
                  <span>Paketleri İncele</span>
                  <ArrowDown className="w-4 h-4 text-zinc-400" />
                </a>
              </div>

              <div className="pt-2 flex items-center gap-3 text-xs text-zinc-400">
                <div className="flex items-center gap-0.5 text-amber-400">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                </div>
                <span>Doğrudan Google İşletme Profili yorum ekranına yönlendirir</span>
              </div>
            </div>

            {/* Right Column: Simulated 3mm Clear Acrylic Coaster Showcase */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[420px]">
                {/* Ambient glow behind coaster */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-6 rounded-[36px] bg-gradient-to-tr from-emerald-500/20 via-teal-500/10 to-transparent blur-2xl"
                />

                {/* Top Floating NFC Wave Badge */}
                <div className="relative z-20 -mb-4 ml-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-zinc-950/90 border border-emerald-500/40 shadow-xl backdrop-blur-md">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                  <Wifi className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-zinc-100 tracking-wide">
                    NFC + QR Aktif
                  </span>
                </div>

                {/* Simulated 3mm Clear Acrylic (Pleksi) Coaster Frame */}
                <div className="relative z-10 p-3.5 sm:p-4 rounded-[28px] bg-gradient-to-br from-white/20 via-white/5 to-white/10 border border-white/25 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,255,255,0.45)] backdrop-blur-md">
                  {/* Subtle acrylic specular highlight */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[28px] bg-gradient-to-tr from-transparent via-white/10 to-white/5"
                  />

                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-zinc-950 shadow-inner aspect-square">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/template-card.png"
                      alt="NFCPATCH 10x10 cm 3mm Şeffaf Pleksi Google Yorum Standı"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Bottom Spec Strip */}
                <div className="relative z-20 -mt-4 mr-4 flex justify-end">
                  <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-zinc-900/95 border border-zinc-800 shadow-xl backdrop-blur-md text-xs text-zinc-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-emerald-400" />
                      3mm Şeffaf Pleksi
                    </span>
                    <span className="text-zinc-700">•</span>
                    <span className="inline-flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                      10×10 cm
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. 3-Step How It Works */}
        <section
          id="nasil-calisir"
          className="scroll-mt-20 py-16 sm:py-24 border-b border-zinc-800/60"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl space-y-3 mb-12">
              <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                3 Adımda Hızlı Deneyim
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Nasıl Çalışır?
              </h2>
              <p className="text-zinc-400 text-sm sm:text-base">
                Müşterinizin yorum bırakmak için işletmenizi Google&apos;da aramasına gerek kalmaz.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.step}
                    className="relative rounded-2xl bg-zinc-900/70 border border-zinc-800 p-6 sm:p-7 hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-zinc-500 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                        ADIM {item.step}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 4. Physical Build Quality Cards */}
        <section
          id="urun-ozellikleri"
          className="scroll-mt-20 py-16 sm:py-24 border-b border-zinc-800/60 bg-zinc-950/50"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl space-y-3 mb-12">
              <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                Fiziksel Üretim Kalitesi
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Yoğun İşletme Kullanımı İçin Tasarlandı
              </h2>
              <p className="text-zinc-400 text-sm sm:text-base">
                İnce kağıt etiketler değil; kafe, restoran ve mağaza masalarına özel uzun ömürlü donanım.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {BUILD_QUALITY_FEATURES.map((feature) => {
                const Icon = feature.icon
                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-emerald-500/30 transition-colors"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="w-11 h-11 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-emerald-400">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[11px] font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                          {feature.badge}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-white">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-zinc-400 leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 5. 3 Business Package Cards */}
        <section id="paketler" className="scroll-mt-20 py-16 sm:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl space-y-3 mb-12">
              <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                Şeffaf B2B Paketleri
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                İşletmenize Uygun Paketi Seçin
              </h2>
              <p className="text-zinc-400 text-sm sm:text-base">
                Adet ve tasarım detaylarını netleştirmek için WhatsApp üzerinden saniyeler içinde teklif alabilirsiniz.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {PACKAGES.map((pkg) => (
                <div
                  key={pkg.name}
                  className={`relative rounded-2xl p-6 sm:p-8 flex flex-col justify-between border transition-all ${
                    pkg.popular
                      ? 'bg-zinc-900 border-emerald-500/50 shadow-2xl shadow-emerald-500/10'
                      : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  {pkg.popular && (
                    <div className="absolute -top-3.5 left-6">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-zinc-950 text-xs font-bold shadow-lg shadow-emerald-500/25">
                        <Star className="w-3.5 h-3.5 fill-zinc-950" />
                        Popüler
                      </span>
                    </div>
                  )}

                  <div className="space-y-5">
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xl font-bold text-white">
                          {pkg.name}
                        </h3>
                      </div>
                      <div className="inline-block font-mono text-sm font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-lg">
                        {pkg.quantity}
                      </div>
                      <p className="text-sm text-zinc-400 leading-relaxed pt-1">
                        {pkg.subtitle}
                      </p>
                    </div>

                    <div className="border-t border-zinc-800/80 pt-5">
                      <ul className="space-y-3">
                        {pkg.features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2.5 text-sm text-zinc-300"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-8">
                    <a
                      href={getPackageWhatsAppUrl(`${pkg.name} (${pkg.quantity})`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all ${
                        pkg.popular
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-500/20'
                          : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-100 border border-zinc-800'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp&apos;tan Teklif Al</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 6. Clean Footer */}
      <footer className="border-t border-zinc-800/80 bg-[#09090b]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <span className="font-semibold text-zinc-300">
              © {new Date().getFullYear()} NFCPATCH
            </span>
            <span className="hidden sm:inline text-zinc-700">•</span>
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              İzmir içi hızlı teslimat / Türkiye geneli anlaşmalı kargo
            </span>
          </div>

          <div className="flex items-center gap-5">
            <a
              href={WHATSAPP_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Destek</span>
            </a>

            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-zinc-600 hover:text-zinc-400 transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>Yönetim</span>
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
