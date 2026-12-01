import { NextRequest, NextResponse } from 'next/server'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { createClient } from '@/utils/supabase/server'
import { CardPayload } from '@/types/database'
import {
  buildWhatsAppUrl,
  getSafeCardType,
  normalizeInstagramInput,
  normalizeSafeHttpUrl,
} from '@/utils/cards'

function createNoStoreRedirect(target: string | URL): NextResponse {
  const response = NextResponse.redirect(target, 307)
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
  response.headers.set('Pragma', 'no-cache')
  return response
}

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

function resolveDirectTargetUrl(
  cardType: 'google_review' | 'instagram' | 'whatsapp' | 'sahibinden',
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const inactiveUrl = new URL('/inactive', request.url)

  try {
    const { code } = await context.params
    const cleanCode = (code || '').trim()

    if (!cleanCode) {
      return createNoStoreRedirect(inactiveUrl)
    }

    const rawSource = (request.nextUrl.searchParams.get('s') || '').toLowerCase()
    const source: 'qr' | 'nfc' | 'unknown' =
      rawSource === 'qr' || rawSource === 'nfc' ? rawSource : 'unknown'

    const supabase = await createClient()

    const { data: product, error } = await supabase
      .from('products')
      .select('id, product_code, status, card_type, target_url, card_payload, businesses(google_review_url)')
      .eq('product_code', cleanCode)
      .maybeSingle()

    if (error || !product || product.status !== 'active') {
      return createNoStoreRedirect(inactiveUrl)
    }

    const cardType = getSafeCardType(product.card_type)
    const userAgent = request.headers.get('user-agent')?.slice(0, 512) || null

    const logScan = () => {
      const logScanPromise = (async () => {
        await supabase.from('scan_events').insert({
          product_id: product.id,
          source,
          user_agent: userAgent,
        })
      })()
      scheduleBackgroundTask(logScanPromise)
    }

    // Interactive mobile card types: IBAN and Multi-Link redirect to /c/[code]
    if (cardType === 'iban' || cardType === 'multi_link') {
      logScan()
      const cardUrl = new URL(`/c/${encodeURIComponent(cleanCode)}`, request.url)
      return createNoStoreRedirect(cardUrl)
    }

    // Direct-redirect card types: google_review, instagram, whatsapp, sahibinden
    const businessData = Array.isArray(product.businesses)
      ? product.businesses[0]
      : product.businesses

    const validTargetUrl = resolveDirectTargetUrl(
      cardType,
      product.target_url,
      (product.card_payload as CardPayload | null) ?? null,
      businessData?.google_review_url
    )

    if (!validTargetUrl) {
      return createNoStoreRedirect(inactiveUrl)
    }

    logScan()
    return createNoStoreRedirect(validTargetUrl)
  } catch {
    return createNoStoreRedirect(inactiveUrl)
  }
}
