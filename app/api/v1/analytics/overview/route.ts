import { NextRequest } from 'next/server'
import { requireAuth } from '@backend/auth/guard'
import { apiOk, handleRouteError } from '@backend/http/response'
import { getAnalyticsOverview } from '@backend/services/analytics.service'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)
  if (!auth.authenticated) return auth.response

  try {
    const rawDays = request.nextUrl.searchParams.get('days')
    const days: 7 | 30 = rawDays === '30' ? 30 : 7
    const overview = await getAnalyticsOverview(auth.supabase, days)
    return apiOk(overview)
  } catch (err) {
    return handleRouteError(err)
  }
}
