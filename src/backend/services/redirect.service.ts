import { getCloudflareContext } from '@opennextjs/cloudflare'
import type { CardPayload, InteractiveCardType, ScanSource } from '@shared/types'
import {
  getSafeCardType,
  isInteractiveCardType,
  normalizeSafeHttpUrl,
  resolveDirectTargetUrl,
} from '@shared/validators'
import { createSupabasePublicClient } from '../config/supabase-server'
import { insertScanEvent } from '../repositories/analytics.repository'
import { findProductByCode } from '../repositories/product.repository'

function scheduleBackgroundTask(task: Promise<unknown>): void {
  const safeTask = task.catch(() => {
    // Analytics failure must never bubble up or disrupt customer redirect
  })

  try {
    const cfContext = getCloudflareContext()
    if (cfContext?.ctx && typeof cfContext.ctx.waitUntil === 'function') {
      cfContext.ctx.waitUntil(safeTask)
      return
    }
  } catch {
    // Outside Cloudflare Workers (e.g., local next dev) — fall back to non-blocking async
  }

  void safeTask
}

export type RedirectResolution =
  | {
      kind: 'inactive'
    }
  | {
      kind: 'interactive_card'
      productCode: string
    }
  | {
      kind: 'external_url'
      url: string
    }

/**
 * Resolves a physical NFC/QR redirect (/r/[code]) and schedules non-blocking scan logging.
 */
export async function resolveProductRedirect(input: {
  productCode: string
  rawSource?: string | null
  userAgent?: string | null
}): Promise<RedirectResolution> {
  const cleanCode = (input.productCode || '').trim()
  if (!cleanCode) {
    return { kind: 'inactive' }
  }

  const normalizedSource = (input.rawSource || '').toLowerCase()
  const source: ScanSource =
    normalizedSource === 'qr' || normalizedSource === 'nfc'
      ? normalizedSource
      : 'unknown'

  const supabase = createSupabasePublicClient()
  const product = await findProductByCode(supabase, cleanCode)

  if (!product || product.status !== 'active') {
    return { kind: 'inactive' }
  }

  const cardType = getSafeCardType(product.card_type)
  const userAgent = input.userAgent ? input.userAgent.slice(0, 512) : null

  const logScan = () => {
    scheduleBackgroundTask(
      insertScanEvent(supabase, {
        productId: product.id,
        source,
        userAgent,
      })
    )
  }

  if (isInteractiveCardType(cardType)) {
    logScan()
    return { kind: 'interactive_card', productCode: cleanCode }
  }

  const businessData = Array.isArray(product.businesses)
    ? product.businesses[0]
    : product.businesses

  const validTargetUrl = resolveDirectTargetUrl(
    cardType as 'google_review' | 'instagram' | 'whatsapp' | 'sahibinden',
    product.target_url,
    (product.card_payload as CardPayload | null) ?? null,
    businessData?.google_review_url
  )

  if (!validTargetUrl) {
    return { kind: 'inactive' }
  }

  logScan()
  return { kind: 'external_url', url: validTargetUrl }
}

export type InteractiveCardResolution =
  | { kind: 'inactive' }
  | { kind: 'redirect'; url: string }
  | {
      kind: 'card'
      displayCode: string
      cardType: InteractiveCardType
      businessName: string | null
      businessCity: string | null
      payload: CardPayload
    }

/**
 * Resolves an interactive mobile card page (/c/[code]) without raw queries in the page component.
 */
export async function resolveInteractiveCard(
  productCode: string
): Promise<InteractiveCardResolution> {
  const cleanCode = (productCode || '').trim()
  if (!cleanCode) {
    return { kind: 'inactive' }
  }

  const supabase = createSupabasePublicClient()
  const product = await findProductByCode(supabase, cleanCode)

  if (!product || product.status !== 'active') {
    return { kind: 'inactive' }
  }

  const cardType = getSafeCardType(product.card_type)
  const businessData = Array.isArray(product.businesses)
    ? product.businesses[0]
    : product.businesses

  if (!isInteractiveCardType(cardType)) {
    const target =
      normalizeSafeHttpUrl(product.target_url) ||
      normalizeSafeHttpUrl(businessData?.google_review_url)
    if (target) {
      return { kind: 'redirect', url: target }
    }
    return { kind: 'inactive' }
  }

  return {
    kind: 'card',
    displayCode: product.display_code,
    cardType: cardType as InteractiveCardType,
    businessName: businessData?.business_name || null,
    businessCity: businessData?.city || null,
    payload: ((product.card_payload as CardPayload | null) || {}) as CardPayload,
  }
}
