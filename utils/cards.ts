import { CardPayload, CardType, Product, getProductBusiness } from '@/types/database'

export interface CardTypeMeta {
  type: CardType
  label: string
  shortLabel: string
  description: string
  templatePath: string
  fallbackTemplatePath: string
  isInteractive: boolean
  badgeClass: string
  pillActiveClass: string
  dotClass: string
  accentHex: string
}

export const CARD_TYPE_META: Record<CardType, CardTypeMeta> = {
  google_review: {
    type: 'google_review',
    label: 'Google Yorum',
    shortLabel: 'Google',
    description: 'Doğrudan 5 yıldız değerlendirme ekranına yönlendirir',
    templatePath: '/template/google_template.jpg',
    fallbackTemplatePath: '/template-card.png',
    isInteractive: false,
    badgeClass:
      'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200/80 dark:border-blue-500/25',
    pillActiveClass: 'bg-blue-600 text-white border-blue-600',
    dotClass: 'bg-blue-500',
    accentHex: '#2563eb',
  },
  instagram: {
    type: 'instagram',
    label: 'Instagram',
    shortLabel: 'Instagram',
    description: 'Tek dokunuşla Instagram profilinize yönlendirir',
    templatePath: '/template/instagram_template.webp',
    fallbackTemplatePath: '/template-card.png',
    isInteractive: false,
    badgeClass:
      'bg-pink-50 dark:bg-pink-500/10 text-pink-700 dark:text-pink-400 border-pink-200/80 dark:border-pink-500/25',
    pillActiveClass: 'bg-pink-600 text-white border-pink-600',
    dotClass: 'bg-pink-500',
    accentHex: '#db2777',
  },
  whatsapp: {
    type: 'whatsapp',
    label: 'WhatsApp',
    shortLabel: 'WhatsApp',
    description: 'Hazır mesajla anında WhatsApp sohbeti başlatır',
    templatePath: '/template/whatsapp_template.webp',
    fallbackTemplatePath: '/template-card.png',
    isInteractive: false,
    badgeClass:
      'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/25',
    pillActiveClass: 'bg-emerald-600 text-white border-emerald-600',
    dotClass: 'bg-emerald-500',
    accentHex: '#10b981',
  },
  iban: {
    type: 'iban',
    label: 'IBAN Hızlı Ödeme',
    shortLabel: 'IBAN',
    description: 'Tek tıkla kopyalanabilir IBAN ödeme kartı açar',
    templatePath: '/template/iban_template.webp',
    fallbackTemplatePath: '/template-card.png',
    isInteractive: true,
    badgeClass:
      'bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-200/80 dark:border-teal-500/25',
    pillActiveClass: 'bg-teal-600 text-white border-teal-600',
    dotClass: 'bg-teal-500',
    accentHex: '#0d9488',
  },
  sahibinden: {
    type: 'sahibinden',
    label: 'Sahibinden',
    shortLabel: 'Sahibinden',
    description: 'Sahibinden mağaza veya ilan sayfanıza yönlendirir',
    templatePath: '/template/sahibinden_template.webp',
    fallbackTemplatePath: '/template-card.png',
    isInteractive: false,
    badgeClass:
      'bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-300/80 dark:border-amber-500/25',
    pillActiveClass: 'bg-amber-500 text-zinc-950 border-amber-500',
    dotClass: 'bg-amber-400',
    accentHex: '#f59e0b',
  },
  multi_link: {
    type: 'multi_link',
    label: 'Çoklu Link',
    shortLabel: 'Çoklu',
    description: 'Google, Instagram, WhatsApp, Sahibinden ve IBAN tek kartta',
    templatePath: '/template/google_template.jpg',
    fallbackTemplatePath: '/template-card.png',
    isInteractive: true,
    badgeClass:
      'bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-200/80 dark:border-violet-500/25',
    pillActiveClass: 'bg-violet-600 text-white border-violet-600',
    dotClass: 'bg-violet-500',
    accentHex: '#7c3aed',
  },
}

export function getSafeCardType(value?: string | null): CardType {
  if (
    value === 'google_review' ||
    value === 'instagram' ||
    value === 'whatsapp' ||
    value === 'iban' ||
    value === 'sahibinden' ||
    value === 'multi_link'
  ) {
    return value
  }
  return 'google_review'
}

export function getTemplateForCardType(cardType?: string | null): {
  primary: string
  fallback: string
} {
  const safe = getSafeCardType(cardType)
  const meta = CARD_TYPE_META[safe]
  return {
    primary: meta.templatePath,
    fallback: meta.fallbackTemplatePath,
  }
}

export function normalizeSafeHttpUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl) return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const parsed = new URL(withProtocol)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

export function normalizeInstagramInput(raw: string): {
  username: string
  url: string
} | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  // If it looks like a full URL or contains instagram.com
  if (/instagram\.com/i.test(trimmed)) {
    const normalized = normalizeSafeHttpUrl(trimmed)
    if (!normalized) return null
    try {
      const parsed = new URL(normalized)
      const segments = parsed.pathname.split('/').filter(Boolean)
      const username = (segments[0] || '').replace(/^@/, '').trim()
      if (!username) {
        return { username: '', url: normalized }
      }
      return {
        username,
        url: `https://instagram.com/${username}`,
      }
    } catch {
      return null
    }
  }

  // Otherwise treat as @username or username
  const username = trimmed.replace(/^@+/, '').replace(/\/.*$/, '').trim()
  if (!username) return null
  return {
    username,
    url: `https://instagram.com/${username}`,
  }
}

export function normalizeWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '')
  if (!digits) return ''
  // 05xx xxx xx xx -> 905xxxxxxxxx
  if (digits.length === 11 && digits.startsWith('0')) {
    return `90${digits.slice(1)}`
  }
  // 5xx xxx xx xx -> 905xxxxxxxxx
  if (digits.length === 10 && digits.startsWith('5')) {
    return `90${digits}`
  }
  // 0090... -> 90...
  if (digits.startsWith('00') && digits.length > 4) {
    return digits.slice(2)
  }
  return digits
}

export function buildWhatsAppUrl(rawPhone: string, message?: string): string | null {
  const normalizedDigits = normalizeWhatsAppPhone(rawPhone)
  if (normalizedDigits.length < 10) return null
  const cleanMsg = (message || '').trim()
  if (cleanMsg) {
    return `https://wa.me/${normalizedDigits}?text=${encodeURIComponent(cleanMsg)}`
  }
  return `https://wa.me/${normalizedDigits}`
}

export function cleanIban(raw: string): string {
  const stripped = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  if (!stripped) return ''
  if (/^\d/.test(stripped)) {
    return `TR${stripped}`.slice(0, 26)
  }
  return stripped.slice(0, 34)
}

export function formatIbanDisplay(raw: string | undefined | null): string {
  if (!raw) return ''
  const compact = cleanIban(raw)
  return compact.replace(/(.{4})/g, '$1 ').trim()
}

export function generateHexToken(bytes = 8): string {
  const arr = new Uint8Array(bytes)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr)
  } else {
    for (let i = 0; i < bytes; i++) {
      arr[i] = Math.floor(Math.random() * 256)
    }
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function getCardDestinationPreview(product: Product): string {
  const cardType = getSafeCardType(product.card_type)
  const payload = (product.card_payload || {}) as CardPayload
  const biz = getProductBusiness(product)

  if (cardType === 'iban') {
    const formatted = formatIbanDisplay(payload.iban)
    if (payload.bank_name && formatted) {
      return `${payload.bank_name} · ${formatted}`
    }
    if (formatted) return formatted
    if (payload.account_holder) return payload.account_holder
    return 'IBAN bilgisi tanımlanmadı'
  }

  if (cardType === 'multi_link') {
    const links = payload.links || {}
    const activeLabels: string[] = []
    if (links.google_review?.enabled && links.google_review.url) activeLabels.push('Google')
    if (links.instagram?.enabled && links.instagram.url) activeLabels.push('Instagram')
    if (links.whatsapp?.enabled && links.whatsapp.url) activeLabels.push('WhatsApp')
    if (links.sahibinden?.enabled && links.sahibinden.url) activeLabels.push('Sahibinden')
    if (links.iban?.enabled && links.iban.iban) activeLabels.push('IBAN')

    if (activeLabels.length > 0) {
      return `${activeLabels.length} aktif öğe (${activeLabels.join(', ')})`
    }
    return 'Çoklu link henüz yapılandırılmadı'
  }

  if (cardType === 'instagram') {
    if (payload.instagram_username) return `@${payload.instagram_username}`
    if (product.target_url) return product.target_url
    return 'Instagram hesabı tanımlanmadı'
  }

  if (cardType === 'whatsapp') {
    if (payload.whatsapp_phone) return `+${normalizeWhatsAppPhone(payload.whatsapp_phone)}`
    if (product.target_url) return product.target_url
    return 'WhatsApp hattı tanımlanmadı'
  }

  if (cardType === 'sahibinden') {
    return product.target_url || payload.sahibinden_url || 'Sahibinden linki tanımlanmadı'
  }

  // google_review
  return product.target_url || biz?.google_review_url || 'Google Yorum linki tanımlanmadı'
}
