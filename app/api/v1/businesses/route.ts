import { NextRequest } from 'next/server'
import type { NewBusinessPayload } from '@shared/types'
import { requireAuth } from '@backend/auth/guard'
import { apiOk, handleRouteError, ServiceError } from '@backend/http/response'
import { createBusiness, listBusinesses } from '@backend/services/business.service'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)
  if (!auth.authenticated) return auth.response

  try {
    const includeStats =
      request.nextUrl.searchParams.get('includeStats') === 'true'
    const result = await listBusinesses(auth.supabase, includeStats)
    return apiOk(result)
  } catch (err) {
    return handleRouteError(err)
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)
  if (!auth.authenticated) return auth.response

  try {
    const body = (await request.json().catch(() => null)) as
      | NewBusinessPayload
      | null

    if (!body || typeof body !== 'object') {
      throw new ServiceError('Geçersiz işletme verisi.', 400, 'VALIDATION_ERROR')
    }

    const created = await createBusiness(auth.supabase, body)
    return apiOk(created, 201)
  } catch (err) {
    return handleRouteError(err)
  }
}
