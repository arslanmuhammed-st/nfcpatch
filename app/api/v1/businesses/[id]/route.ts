import { NextRequest } from 'next/server'
import type { UpdateBusinessInput } from '@shared/types'
import { requireAuth } from '@backend/auth/guard'
import { apiOk, handleRouteError, ServiceError } from '@backend/http/response'
import { updateBusiness } from '@backend/services/business.service'

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request)
  if (!auth.authenticated) return auth.response

  try {
    const { id } = await context.params
    if (!id?.trim()) {
      throw new ServiceError('Geçersiz işletme kimliği.', 400, 'VALIDATION_ERROR')
    }

    const body = (await request.json().catch(() => null)) as
      | UpdateBusinessInput
      | null
    if (!body || typeof body !== 'object') {
      throw new ServiceError('Geçersiz güncelleme verisi.', 400, 'VALIDATION_ERROR')
    }

    const updated = await updateBusiness(auth.supabase, id.trim(), body)
    return apiOk(updated)
  } catch (err) {
    return handleRouteError(err)
  }
}
