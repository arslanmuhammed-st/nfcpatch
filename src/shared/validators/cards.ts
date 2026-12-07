import { CARD_TYPE_META } from '../constants/cards'
import {
  CardPayload,
  CardType,
  DirectCardType,
  Product,
  getProductBusiness,
} from '../types/domain'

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

export function isInteractiveCardType(cardType: CardType): boolean {
  return cardType === 'iban' || cardType === 'multi_link'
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

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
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

export function resolveDirectTargetUrl(
  cardType: DirectCardType,
  targetUrl: string | null | undefined,
  payload: CardPayload | null | undefined,
  businessGoogleUrl: string | null | undefined
): string | null {
  const direct = normalizeSafeHttpUrl(targetUrl)
  if (direct) return direct

  if (cardType === 'google_review') {
    return normalizeSafeHttpUrl(businessGoogleUrl)
  }

  if (cardType === 'instagram' && payload?.instagram_username) {
    return normalizeInstagramInput(payload.instagram_username)?.url || null
  }

  if (cardType === 'whatsapp' && payload?.whatsapp_phone) {
    return buildWhatsAppUrl(payload.whatsapp_phone, payload.whatsapp_message)
  }

  if (cardType === 'sahibinden' && payload?.sahibinden_url) {
    return normalizeSafeHttpUrl(payload.sahibinden_url)
  }

  return normalizeSafeHttpUrl(businessGoogleUrl)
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

  return product.target_url || biz?.google_review_url || 'Google Yorum linki tanımlanmadı'
}

export interface CardFormInput {
  googleUrl?: string
  fallbackBusinessGoogleUrl?: string | null
  instagramInput?: string
  whatsappPhone?: string
  whatsappMessage?: string
  ibanHolder?: string
  ibanBank?: string
  ibanValue?: string
  ibanNote?: string
  sahibindenUrl?: string
  multiLink?: {
    title?: string
    subtitle?: string
    fallbackTitle?: string
    google?: { enabled: boolean; url: string }
    instagram?: { enabled: boolean; input: string }
    whatsapp?: { enabled: boolean; phone: string; message?: string }
    sahibinden?: { enabled: boolean; url: string }
    iban?: {
      enabled: boolean
      account_holder: string
      bank_name: string
      iban: string
      note?: string
    }
  }
}

export type CardValidationResult =
  | {
      ok: true
      targetUrl: string | null
      cardPayload: CardPayload
    }
  | {
      ok: false
      error: string
    }

export function validateAndBuildCardConfig(
  cardType: CardType,
  input: CardFormInput
): CardValidationResult {
  if (cardType === 'google_review') {
    const effectiveUrl =
      (input.googleUrl || '').trim() || input.fallbackBusinessGoogleUrl || ''
    const normalized = normalizeSafeHttpUrl(effectiveUrl)
    if (!normalized) {
      return { ok: false, error: 'Geçerli bir Google Yorum linki girin.' }
    }
    return { ok: true, targetUrl: normalized, cardPayload: {} }
  }

  if (cardType === 'instagram') {
    const parsed = normalizeInstagramInput(input.instagramInput || '')
    if (!parsed) {
      return {
        ok: false,
        error:
          'Geçerli bir Instagram kullanıcı adı (@kullanici) veya profil linki girin.',
      }
    }
    return {
      ok: true,
      targetUrl: parsed.url,
      cardPayload: {
        instagram_username: parsed.username || undefined,
      },
    }
  }

  if (cardType === 'whatsapp') {
    const rawPhone = (input.whatsappPhone || '').trim()
    const rawMsg = (input.whatsappMessage || '').trim()
    const waUrl = buildWhatsAppUrl(rawPhone, rawMsg)
    if (!waUrl) {
      return {
        ok: false,
        error: 'Geçerli bir WhatsApp telefon numarası girin (örn: 05xx xxx xx xx).',
      }
    }
    return {
      ok: true,
      targetUrl: waUrl,
      cardPayload: {
        whatsapp_phone: rawPhone,
        whatsapp_message: rawMsg || undefined,
      },
    }
  }

  if (cardType === 'iban') {
    const holder = (input.ibanHolder || '').trim()
    const compact = cleanIban(input.ibanValue || '')
    if (!holder) {
      return {
        ok: false,
        error: 'IBAN kartı için Alıcı Ad Soyad / Ünvan zorunludur.',
      }
    }
    if (compact.length < 16) {
      return {
        ok: false,
        error: 'Geçerli bir TR IBAN numarası girin (26 karakter).',
      }
    }
    return {
      ok: true,
      targetUrl: null,
      cardPayload: {
        account_holder: holder,
        bank_name: (input.ibanBank || '').trim() || 'Banka Hesabı',
        iban: compact,
        note: (input.ibanNote || '').trim() || undefined,
      },
    }
  }

  if (cardType === 'sahibinden') {
    const normalized = normalizeSafeHttpUrl(input.sahibindenUrl || '')
    if (!normalized) {
      return {
        ok: false,
        error: 'Geçerli bir Sahibinden mağaza veya ilan linki girin.',
      }
    }
    return {
      ok: true,
      targetUrl: normalized,
      cardPayload: {
        sahibinden_url: normalized,
      },
    }
  }

  // multi_link
  const ml = input.multiLink || {}
  const links: NonNullable<CardPayload['links']> = {}
  let activeCount = 0

  if (ml.google?.enabled && ml.google.url.trim()) {
    const u = normalizeSafeHttpUrl(ml.google.url)
    if (!u) {
      return {
        ok: false,
        error: 'Çoklu Link içindeki Google Yorum URL geçersiz.',
      }
    }
    links.google_review = { enabled: true, url: u, label: 'Google Yorum' }
    activeCount++
  }

  if (ml.instagram?.enabled && ml.instagram.input.trim()) {
    const parsed = normalizeInstagramInput(ml.instagram.input)
    if (!parsed) {
      return {
        ok: false,
        error: 'Çoklu Link içindeki Instagram hesabı geçersiz.',
      }
    }
    links.instagram = {
      enabled: true,
      input: parsed.username || ml.instagram.input.trim(),
      url: parsed.url,
      label: 'Instagram',
    }
    activeCount++
  }

  if (ml.whatsapp?.enabled && ml.whatsapp.phone.trim()) {
    const u = buildWhatsAppUrl(ml.whatsapp.phone, ml.whatsapp.message)
    if (!u) {
      return {
        ok: false,
        error: 'Çoklu Link içindeki WhatsApp numarası geçersiz.',
      }
    }
    links.whatsapp = {
      enabled: true,
      phone: ml.whatsapp.phone.trim(),
      message: (ml.whatsapp.message || '').trim() || undefined,
      url: u,
      label: 'WhatsApp',
    }
    activeCount++
  }

  if (ml.sahibinden?.enabled && ml.sahibinden.url.trim()) {
    const u = normalizeSafeHttpUrl(ml.sahibinden.url)
    if (!u) {
      return {
        ok: false,
        error: 'Çoklu Link içindeki Sahibinden linki geçersiz.',
      }
    }
    links.sahibinden = { enabled: true, url: u, label: 'Sahibinden Mağaza' }
    activeCount++
  }

  if (ml.iban?.enabled && ml.iban.iban.trim()) {
    const compact = cleanIban(ml.iban.iban)
    if (compact.length < 16) {
      return {
        ok: false,
        error: 'Çoklu Link içindeki IBAN numarası geçersiz.',
      }
    }
    links.iban = {
      enabled: true,
      account_holder:
        ml.iban.account_holder.trim() ||
        (ml.title || '').trim() ||
        'Hesap Sahibi',
      bank_name: ml.iban.bank_name.trim() || 'Banka Hesabı',
      iban: compact,
      note: (ml.iban.note || '').trim() || undefined,
    }
    activeCount++
  }

  if (activeCount === 0) {
    return {
      ok: false,
      error: 'Çoklu Link kartı için en az bir aktif bağlantı veya IBAN etkinleştirin.',
    }
  }

  return {
    ok: true,
    targetUrl: null,
    cardPayload: {
      title: (ml.title || '').trim() || (ml.fallbackTitle || '').trim() || undefined,
      subtitle: (ml.subtitle || '').trim() || undefined,
      links,
    },
  }
}
