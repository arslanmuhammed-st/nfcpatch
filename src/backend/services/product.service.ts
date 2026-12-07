import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  Business,
  BulkProductActionInput,
  BulkProductActionResult,
  CardType,
  CreateBatchProductsInput,
  CreateBatchProductsResult,
  NfcType,
  PaginatedProductsData,
  Product,
  ProductDetailData,
  ProductStatus,
  UpdateProductInput,
  UpdateProductResult,
} from '@shared/types'
import { getSafeCardType, normalizeUrl } from '@shared/validators'
import { ServiceError } from '../http/response'
import {
  getProductScanSummary,
  getScanCountsForProductIds,
} from '../repositories/analytics.repository'
import {
  createBusinessRecord,
  findBusinessById,
  updateBusinessRecord,
} from '../repositories/business.repository'
import {
  bulkActivateProducts,
  bulkAssignProductsToBusiness,
  bulkDisableProducts,
  findExistingProductCodes,
  findProductById,
  getHighestProductCodeNumber,
  insertProductBatch,
  listProductsForPrint,
  listProductsPaginated,
  listUnassignedProducts,
  updateProductById,
  type ProductBatchInsertRow,
  type ProductPatchData,
} from '../repositories/product.repository'

export async function getPaginatedProducts(
  supabase: SupabaseClient,
  params: {
    page?: number
    pageSize?: number
    status?: 'all' | ProductStatus
    cardType?: 'all' | CardType
    search?: string
  }
): Promise<PaginatedProductsData> {
  const page = Math.max(1, Math.floor(params.page || 1))
  const pageSize = Math.min(100, Math.max(1, Math.floor(params.pageSize || 25)))

  const { items, totalCount } = await listProductsPaginated(supabase, {
    page,
    pageSize,
    status: params.status || 'all',
    cardType: params.cardType || 'all',
    search: params.search || '',
  })

  const visibleIds = items.map((p) => p.id)
  const scanCounts = await getScanCountsForProductIds(supabase, visibleIds)
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))

  return {
    items,
    totalCount,
    page,
    pageSize,
    totalPages,
    scanCounts,
  }
}

export async function getUnassignedProducts(
  supabase: SupabaseClient,
  search = '',
  limit = 60
): Promise<Product[]> {
  return listUnassignedProducts(supabase, search, Math.min(200, Math.max(1, limit)))
}

export async function getProductsForPrint(
  supabase: SupabaseClient,
  ids?: string[]
): Promise<Product[]> {
  return listProductsForPrint(supabase, ids)
}

export async function getNextSuggestedProductCode(
  supabase: SupabaseClient
): Promise<{ nextStart: number }> {
  const highest = await getHighestProductCodeNumber(supabase)
  return { nextStart: highest > 0 ? highest + 1 : 1 }
}

export async function getProductDetail(
  supabase: SupabaseClient,
  id: string
): Promise<ProductDetailData> {
  const [product, scanSummary] = await Promise.all([
    findProductById(supabase, id),
    getProductScanSummary(supabase, id),
  ])

  if (!product) {
    throw new ServiceError('Kart bulunamadı.', 404, 'NOT_FOUND')
  }

  return { product, scanSummary }
}

export async function createProductBatch(
  supabase: SupabaseClient,
  input: CreateBatchProductsInput
): Promise<CreateBatchProductsResult> {
  const start = Math.max(1, Math.floor(input.startNum))
  const total = Math.min(2000, Math.max(1, Math.floor(input.count)))
  const end = start + total - 1
  const cardType = getSafeCardType(input.cardType)
  const nfcType: NfcType =
    input.nfcType === 'anti_metal' ? 'anti_metal' : 'standard'

  const candidateCodes: string[] = []
  for (let i = 0; i < total; i++) {
    candidateCodes.push(String(start + i).padStart(4, '0'))
  }

  const existingSet = await findExistingProductCodes(supabase, candidateCodes)

  const rowsToInsert: ProductBatchInsertRow[] = []
  for (const code of candidateCodes) {
    if (!existingSet.has(code)) {
      rowsToInsert.push({
        product_code: code,
        display_code: `QR-${code}`,
        card_type: cardType,
        card_payload: {},
        nfc_type: nfcType,
        status: 'unassigned',
      })
    }
  }

  if (rowsToInsert.length === 0) {
    const startPadded = String(start).padStart(4, '0')
    const endPadded = String(end).padStart(4, '0')
    throw new ServiceError(
      `${startPadded} – ${endPadded} aralığındaki tüm ürün kodları zaten envanterde mevcut.`,
      409,
      'CODES_EXIST'
    )
  }

  const insertedCount = await insertProductBatch(supabase, rowsToInsert, 200)

  return {
    insertedCount,
    skippedCount: candidateCodes.length - rowsToInsert.length,
    firstDisplayCode: rowsToInsert[0]?.display_code || null,
    lastDisplayCode: rowsToInsert[rowsToInsert.length - 1]?.display_code || null,
  }
}

export async function updateProduct(
  supabase: SupabaseClient,
  id: string,
  input: UpdateProductInput
): Promise<UpdateProductResult> {
  let targetBusinessId = input.business_id
  let createdBusiness: Business | undefined

  if (input.new_business) {
    const cleanName = (input.new_business.business_name || '').trim()
    if (!cleanName) {
      throw new ServiceError(
        'Yeni işletme eklemek için İşletme Adı girin.',
        400,
        'VALIDATION_ERROR'
      )
    }

    const rawGoogle = (input.new_business.google_review_url || '').trim()
    createdBusiness = await createBusinessRecord(supabase, {
      business_name: cleanName,
      google_review_url: rawGoogle ? normalizeUrl(rawGoogle) : '',
      city: (input.new_business.city || '').trim() || 'İzmir',
      notes: (input.new_business.notes || '').trim() || null,
    })
    targetBusinessId = createdBusiness.id
  } else if (
    targetBusinessId &&
    input.card_type === 'google_review' &&
    input.target_url
  ) {
    // If google_review card and linked business has no google_review_url yet, populate it smoothly
    const existingBiz = await findBusinessById(supabase, targetBusinessId)
    if (existingBiz && !existingBiz.google_review_url) {
      await updateBusinessRecord(supabase, targetBusinessId, {
        google_review_url: input.target_url,
      })
    }
  }

  const patch: ProductPatchData = {}
  if (typeof input.status !== 'undefined') patch.status = input.status
  if (typeof input.card_type !== 'undefined') {
    patch.card_type = getSafeCardType(input.card_type)
  }
  if (typeof input.nfc_type !== 'undefined') {
    patch.nfc_type = input.nfc_type === 'anti_metal' ? 'anti_metal' : 'standard'
  }
  if (typeof input.target_url !== 'undefined') patch.target_url = input.target_url
  if (typeof input.card_payload !== 'undefined') {
    patch.card_payload = input.card_payload ?? {}
  }
  if (typeof targetBusinessId !== 'undefined') {
    patch.business_id = targetBusinessId
  }
  if (typeof input.activated_at !== 'undefined') {
    patch.activated_at = input.activated_at
  }

  const product = await updateProductById(supabase, id, patch)
  return { product, createdBusiness }
}

export async function bulkUpdateProducts(
  supabase: SupabaseClient,
  input: BulkProductActionInput
): Promise<BulkProductActionResult> {
  const ids = Array.isArray(input.ids) ? input.ids.filter(Boolean) : []
  if (ids.length === 0) {
    throw new ServiceError('En az bir kart seçilmelidir.', 400, 'VALIDATION_ERROR')
  }

  if (input.action === 'activate') {
    const updatedIds = await bulkActivateProducts(supabase, ids)
    return {
      updatedCount: updatedIds.length,
      updatedIds,
    }
  }

  if (input.action === 'disable') {
    const updatedIds = await bulkDisableProducts(supabase, ids)
    return {
      updatedCount: updatedIds.length,
      updatedIds,
    }
  }

  if (input.action === 'assign_business') {
    let targetBusinessId = input.business_id || ''
    let createdBusiness: Business | undefined

    if (input.new_business) {
      const cleanName = (input.new_business.business_name || '').trim()
      const cleanUrl = (input.new_business.google_review_url || '').trim()
      if (!cleanName || !cleanUrl) {
        throw new ServiceError(
          'İşletme adı ve Google Yorum linki zorunludur.',
          400,
          'VALIDATION_ERROR'
        )
      }

      createdBusiness = await createBusinessRecord(supabase, {
        business_name: cleanName,
        google_review_url: normalizeUrl(cleanUrl),
        city: (input.new_business.city || '').trim() || 'İzmir',
        notes: (input.new_business.notes || '').trim() || null,
      })
      targetBusinessId = createdBusiness.id
    }

    if (!targetBusinessId) {
      throw new ServiceError('Lütfen bir işletme seçin.', 400, 'VALIDATION_ERROR')
    }

    const updatedIds = await bulkAssignProductsToBusiness(
      supabase,
      ids,
      targetBusinessId,
      new Date().toISOString()
    )

    return {
      updatedCount: updatedIds.length,
      updatedIds,
      createdBusiness,
    }
  }

  throw new ServiceError('Geçersiz toplu işlem türü.', 400, 'VALIDATION_ERROR')
}
