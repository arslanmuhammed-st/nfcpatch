import { NextRequest } from 'next/server'
import type { CardType, CreateBatchProductsInput, ProductStatus } from '@shared/types'
import { requireAuth } from '@backend/auth/guard'
import { apiOk, handleRouteError, ServiceError } from '@backend/http/response'
import {
  createProductBatch,
  getNextSuggestedProductCode,
  getPaginatedProducts,
  getProductsForPrint,
  getUnassignedProducts,
} from '@backend/services/product.service'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)
  if (!auth.authenticated) return auth.response

  try {
    const sp = request.nextUrl.searchParams
    const mode = sp.get('mode')

    if (mode === 'next-code') {
      const data = await getNextSuggestedProductCode(auth.supabase)
      return apiOk(data)
    }

    if (mode === 'unassigned') {
      const search = sp.get('search') || ''
      const limit = parseInt(sp.get('limit') || '60', 10) || 60
      const items = await getUnassignedProducts(auth.supabase, search, limit)
      return apiOk({ items })
    }

    if (sp.get('all') === 'true' || sp.has('ids')) {
      const rawIds = sp.get('ids') || ''
      const ids = rawIds
        ? rawIds
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
        : undefined
      const items = await getProductsForPrint(auth.supabase, ids)
      return apiOk({ items })
    }

    const page = parseInt(sp.get('page') || '1', 10) || 1
    const pageSize = parseInt(sp.get('pageSize') || '25', 10) || 25
    const status = (sp.get('status') || 'all') as 'all' | ProductStatus
    const cardType = (sp.get('cardType') || 'all') as 'all' | CardType
    const search = sp.get('search') || ''

    const result = await getPaginatedProducts(auth.supabase, {
      page,
      pageSize,
      status,
      cardType,
      search,
    })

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
      | Partial<CreateBatchProductsInput>
      | null

    if (!body || typeof body.startNum !== 'number' || typeof body.count !== 'number') {
      throw new ServiceError(
        'startNum ve count sayısal alanları zorunludur.',
        400,
        'VALIDATION_ERROR'
      )
    }

    const result = await createProductBatch(auth.supabase, {
      startNum: body.startNum,
      count: body.count,
      cardType: body.cardType || 'google_review',
      nfcType: body.nfcType || 'standard',
    })

    return apiOk(result, 201)
  } catch (err) {
    return handleRouteError(err)
  }
}
