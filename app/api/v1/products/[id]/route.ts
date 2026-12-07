import { NextRequest } from 'next/server'
import type { UpdateProductInput } from '@shared/types'
import { requireAuth } from '@backend/auth/guard'
import { apiOk, handleRouteError, ServiceError } from '@backend/http/response'
import { getProductDetail, updateProduct } from '@backend/services/product.service'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request)
  if (!auth.authenticated) return auth.response

  try {
    const { id } = await context.params
    if (!id?.trim()) {
      throw new ServiceError('Geçersiz kart kimliği.', 400, 'VALIDATION_ERROR')
    }

    const data = await getProductDetail(auth.supabase, id.trim())
    return apiOk(data)
  } catch (err) {
    return handleRouteError(err)
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request)
  if (!auth.authenticated) return auth.response

  try {
    const { id } = await context.params
    if (!id?.trim()) {
      throw new ServiceError('Geçersiz kart kimliği.', 400, 'VALIDATION_ERROR')
    }

    const body = (await request.json().catch(() => null)) as UpdateProductInput | null
    if (!body || typeof body !== 'object') {
      throw new ServiceError('Geçersiz istek gövdesi.', 400, 'VALIDATION_ERROR')
    }

    const result = await updateProduct(auth.supabase, id.trim(), body)
    return apiOk(result)
  } catch (err) {
    return handleRouteError(err)
  }
}
