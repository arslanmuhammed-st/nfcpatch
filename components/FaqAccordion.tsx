'use client'

import { Accordion, AccordionItemData } from '@/components/ui/primitives'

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

export default function FaqAccordion() {
  return <Accordion items={FAQ_ITEMS} defaultOpenId="nasil-calisir" />
}
