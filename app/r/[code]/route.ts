import { NextRequest, NextResponse } from 'next/server'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { createClient } from '@/utils/supabase/server'

function normalizeRedirectUrl(rawUrl: string | undefined | null): string | null {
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
    // Outside Cloudflare Workers (e.g., local next dev) — fall back to non-blocking fire-and-forget
  }

  void safeTask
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
      .select('id, status, businesses(google_review_url)')
      .eq('product_code', cleanCode)
      .maybeSingle()

    if (error || !product || product.status !== 'active') {
      return createNoStoreRedirect(inactiveUrl)
    }

    const businessData = Array.isArray(product.businesses)
      ? product.businesses[0]
      : product.businesses

    const validTargetUrl = normalizeRedirectUrl(businessData?.google_review_url)

    if (!validTargetUrl) {
      return createNoStoreRedirect(inactiveUrl)
    }

    const userAgent = request.headers.get('user-agent')?.slice(0, 512) || null

    // Non-blocking scan logging via Cloudflare ctx.waitUntil with safe fallback
    const logScanPromise = (async () => {
      await supabase.from('scan_events').insert({
        product_id: product.id,
        source,
        user_agent: userAgent,
      })
    })()

    scheduleBackgroundTask(logScanPromise)

    return createNoStoreRedirect(validTargetUrl)
  } catch {
    return createNoStoreRedirect(inactiveUrl)
  }
}
