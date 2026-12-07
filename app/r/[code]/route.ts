import { NextRequest, NextResponse } from 'next/server'
import { ROUTES } from '@shared/constants'
import { resolveProductRedirect } from '@backend/services/redirect.service'

function createNoStoreRedirect(target: string | URL): NextResponse {
  const response = NextResponse.redirect(target, 307)
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
  response.headers.set('Pragma', 'no-cache')
  return response
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const inactiveUrl = new URL(ROUTES.INACTIVE, request.url)

  try {
    const { code } = await context.params
    const resolution = await resolveProductRedirect({
      productCode: code,
      rawSource: request.nextUrl.searchParams.get('s'),
      userAgent: request.headers.get('user-agent'),
    })

    if (resolution.kind === 'interactive_card') {
      return createNoStoreRedirect(
        new URL(ROUTES.card(resolution.productCode), request.url)
      )
    }

    if (resolution.kind === 'external_url') {
      return createNoStoreRedirect(resolution.url)
    }

    return createNoStoreRedirect(inactiveUrl)
  } catch {
    return createNoStoreRedirect(inactiveUrl)
  }
}
