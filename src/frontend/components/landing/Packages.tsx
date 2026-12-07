'use client'

import {
  Check,
  MessageCircle,
  ArrowUpRight,
  Utensils,
  Scissors,
  Store,
  Building,
  Briefcase,
} from 'lucide-react'
import {
  WHATSAPP_DEFAULT_CTA_URL,
  buildContactWhatsAppUrl,
} from '@shared/constants'
import { Accordion, type AccordionItemData } from '@frontend/components/ui/primitives'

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

const FAQ_ITEMS: AccordionItemData[] = [
  {
    id: 'nasil-calisir',
    question: 'NFCPATCH nasıl çalışır?',
    answer:
      'Her NFCPATCH ürününün içinde programlanmış bir NFC çip ve yüzeyinde yüksek kontrastlı bir QR kod bulunur. Müşteriniz telefonunu ürüne yaklaştırdığında veya QR kodu okuttuğunda, NFCPATCH dinamik yönlendirme altyapısı üzerinden doğrudan işletmenizin seçtiği hedef sayfaya ulaşır.',
  },
  {
    id: 'qr-nasil',
    question: 'Müşteriler QR kodu nasıl kullanır?',
    answer:
      'Müşteriler telefonlarının standart kamera uygulamasını açıp ürünün üzerindeki QR koda doğrulttuğunda ekranda beliren bağlantıya dokunarak ek bir uygulama indirmeden ilgili sayfayı açabilir.',
  },
  {
    id: 'nfc-destegi-yoksa',
    question: 'Telefonunda NFC olmayan müşteriler QR kodu kullanabilir mi?',
    answer:
      'Evet. NFC özelliği olmayan, kapalı olan veya cihaz onay ekranı gerektiren tüm telefonlarda ürünün üzerindeki baskılı QR kod aynı hedef bağlantıyı sorunsuz şekilde açar.',
  },
  {
    id: 'link-degisir-mi',
    question: 'Hedef bağlantı sonradan değiştirilebilir mi?',
    answer:
      'Evet. NFCPATCH dinamik yönlendirme altyapısı sayesinde Google yorum linkiniz, Instagram hesabınız, WhatsApp hattınız veya IBAN bilginiz değiştiğinde yeni ürün bastırmanıza gerek kalmadan uzaktan güncellenir.',
  },
  {
    id: 'hangi-yuzeyler',
    question: 'Ürün hangi yüzeylerde kullanılabilir?',
    answer:
      'Kaymaz siyah EVA taban sayesinde ahşap, mermer, cam, laminat ve tezgâh yüzeylerinde sabit şekilde kullanılabilir. Paslanmaz çelik veya metal masa yüzeyleri için Anti-Metal NFC çip seçeneği sunulmaktadır.',
  },
  {
    id: 'nasil-siparis',
    question: 'İşletmem için nasıl sipariş verebilirim?',
    answer:
      'Sayfadaki WhatsApp teklif butonları üzerinden işletme adınızı, istediğiniz kart türlerini ve adedini iletmeniz yeterlidir. Tasarım uyarlaması ve üretim detayları WhatsApp üzerinden hızlıca planlanır.',
  },
]

export default function Packages() {
  return (
    <>
      {/* Packages */}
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
                    href={buildContactWhatsAppUrl(
                      `Merhaba, NFCPATCH "${pkg.name} (${pkg.quantity})" paketi için fiyat teklifi ve bilgi almak istiyorum.`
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

      {/* Industry Use Cases */}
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

      {/* FAQ Accordion */}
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

          <Accordion items={FAQ_ITEMS} defaultOpenId="nasil-calisir" />
        </div>
      </section>

      {/* Final WhatsApp Contact CTA */}
      <section className="border-t border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0d0d10] py-16 sm:py-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto rounded-3xl bg-[#f7f7f9] dark:bg-[#111114] border border-black/[0.09] dark:border-white/[0.09] p-8 sm:p-12 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111114] dark:text-[#fafafa]">
            İşletmeniz için NFCPATCH hazırlayalım.
          </h2>
          <p className="text-sm sm:text-base text-[#5c5e66] dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
            İhtiyacınız olan kart türlerini ve adet bilgisini paylaşın; WhatsApp
            üzerinden hızlıca fiyat teklifi ve tasarım planı oluşturalım.
          </p>
          <div className="pt-1">
            <a
              href={WHATSAPP_DEFAULT_CTA_URL}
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
    </>
  )
}
