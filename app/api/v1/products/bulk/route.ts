import { NextRequest } from 'next/server'
import type { BulkProductActionInput } from '@shared/types'
import { requireAuth } from '@backend/auth/guard'
import { apiOk, handleRouteError, ServiceError } from '@backend/http/response'
import { bulkUpdateProducts } from '@backend/services/product.service'

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)
  if (!auth.authenticated) return auth.response

  try {
    const body = (await request.json().catch(() => null)) as
      | BulkProductActionInput
      | null

    if (!body || typeof body !== 'object') {
      throw new ServiceError('Geçersiz toplu işlem isteği.', 400, 'VALIDATION_ERROR')
    }

    const result = await bulkUpdateProducts(auth.supabase, body)
    return apiOk(result)
  } catch (err) {
    return handleRouteError(err)
  }
}
