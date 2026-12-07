import { NextRequest } from 'next/server'
import { apiError, apiOk, handleRouteError } from '@backend/http/response'
import { getPortalOverviewByToken } from '@backend/services/portal.service'

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params
    const overview = await getPortalOverviewByToken(token)

    if (!overview) {
      return apiError(
        'Geçersiz veya süresi dolmuş müşteri paneli bağlantısı.',
        404,
        'PORTAL_NOT_FOUND'
      )
    }

    return apiOk(overview)
  } catch (err) {
    return handleRouteError(err)
  }
}
