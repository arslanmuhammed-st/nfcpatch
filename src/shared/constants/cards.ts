import type { CardType, NfcType, ProductStatus, ScanSource } from '../types/domain'

export const ALL_CARD_TYPES: readonly CardType[] = [
  'google_review',
  'instagram',
  'whatsapp',
  'iban',
  'sahibinden',
  'multi_link',
] as const

export const PRODUCT_STATUSES: readonly ProductStatus[] = [
  'unassigned',
  'active',
  'disabled',
] as const

export const NFC_TYPES: readonly NfcType[] = ['standard', 'anti_metal'] as const

export const SCAN_SOURCES: readonly ScanSource[] = ['qr', 'nfc', 'unknown'] as const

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

export const TURKISH_BANKS = [
  'Ziraat Bankası',
  'Garanti BBVA',
  'Türkiye İş Bankası',
  'Yapı Kredi',
  'Akbank',
  'QNB Finansbank',
  'VakıfBank',
  'Halkbank',
  'DenizBank',
  'TEB',
  'Enpara.com',
  'Kuveyt Türk',
  'ING Türkiye',
  'Albaraka Türk',
  'Papara',
] as const

export const DEFAULT_SITE_URL = 'https://nfcpatch.link'
export const WHATSAPP_CONTACT_NUMBER = '905070982901'

export const WHATSAPP_DEFAULT_CTA_URL =
  'https://wa.me/905070982901?text=Merhaba%2C%20NFCPATCH%20ak%C4%B1ll%C4%B1%20NFC%20%26%20QR%20kartlar%C4%B1%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum.'

export function buildContactWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_CONTACT_NUMBER}?text=${encodeURIComponent(message)}`
}

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  INACTIVE: '/inactive',
  DASHBOARD: '/dashboard',
  DASHBOARD_PRINT: '/dashboard/print',
  redirect: (code: string, source?: 'qr' | 'nfc') =>
    source ? `/r/${encodeURIComponent(code)}?s=${source}` : `/r/${encodeURIComponent(code)}`,
  card: (code: string) => `/c/${encodeURIComponent(code)}`,
  portal: (token: string) => `/b/${encodeURIComponent(token)}`,
  API_V1: {
    PRODUCTS: '/api/v1/products',
    PRODUCT_BY_ID: (id: string) => `/api/v1/products/${encodeURIComponent(id)}`,
    PRODUCTS_BULK: '/api/v1/products/bulk',
    BUSINESSES: '/api/v1/businesses',
    BUSINESS_BY_ID: (id: string) => `/api/v1/businesses/${encodeURIComponent(id)}`,
    ANALYTICS_OVERVIEW: '/api/v1/analytics/overview',
    PORTAL_BY_TOKEN: (token: string) => `/api/v1/portal/${encodeURIComponent(token)}`,
  },
} as const
