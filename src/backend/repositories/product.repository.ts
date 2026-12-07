import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  CardPayload,
  CardType,
  NfcType,
  Product,
  ProductStatus,
} from '@shared/types'

const PRODUCT_WITH_BUSINESS_SELECT = `
  id,
  product_code,
  display_code,
  card_type,
  target_url,
  card_payload,
  nfc_type,
  status,
  business_id,
  activated_at,
  created_at,
  businesses (
    id,
    business_name,
    google_review_url,
    city,
    notes,
    access_token,
    created_at
  )
`

const PRODUCT_PRINT_SELECT =
  'id, product_code, display_code, card_type, nfc_type, status, business_id, activated_at, created_at'

export interface ProductRedirectRow {
  id: string
  product_code: string
  display_code: string
  status: ProductStatus
  card_type: CardType
  target_url: string | null
  card_payload: CardPayload | null
  businesses?:
    | {
        id: string
        business_name: string
        google_review_url: string | null
        city: string | null
      }
    | {
        id: string
        business_name: string
        google_review_url: string | null
        city: string | null
      }[]
    | null
}

export interface ProductBatchInsertRow {
  product_code: string
  display_code: string
  card_type: CardType
  card_payload: Record<string, never>
  nfc_type: NfcType
  status: ProductStatus
}

export interface ProductPatchData {
  status?: ProductStatus
  card_type?: CardType
  nfc_type?: NfcType
  target_url?: string | null
  card_payload?: CardPayload | null
  business_id?: string | null
  activated_at?: string | null
}

export async function findProductByCode(
  supabase: SupabaseClient,
  productCode: string
): Promise<ProductRedirectRow | null> {
  const { data, error } = await supabase
    .from('products')
    .select(
      `
      id,
      product_code,
      display_code,
      status,
      card_type,
      target_url,
      card_payload,
      businesses (
        id,
        business_name,
        google_review_url,
        city
      )
    `
    )
    .eq('product_code', productCode)
    .maybeSingle()

  if (error || !data) return null
  return data as unknown as ProductRedirectRow
}

export async function findProductById(
  supabase: SupabaseClient,
  id: string
): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_WITH_BUSINESS_SELECT)
    .eq('id', id)
    .maybeSingle()

  if (error || !data) return null
  return data as unknown as Product
}

export async function listProductsPaginated(
  supabase: SupabaseClient,
  params: {
    page: number
    pageSize: number
    status?: 'all' | ProductStatus
    cardType?: 'all' | CardType
    search?: string
  }
): Promise<{ items: Product[]; totalCount: number }> {
  const { page, pageSize, status = 'all', cardType = 'all', search = '' } = params
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const cleanSearch = search.trim()

  let matchedBusinessIds: string[] = []
  if (cleanSearch) {
    const safeTerm = cleanSearch.replace(/[,()]/g, ' ').trim()
    if (safeTerm) {
      const { data: matchingBiz } = await supabase
        .from('businesses')
        .select('id')
        .or(`business_name.ilike.%${safeTerm}%,city.ilike.%${safeTerm}%`)
        .limit(100)

      if (matchingBiz) {
        matchedBusinessIds = (matchingBiz as { id: string }[]).map((b) => b.id)
      }
    }
  }

  let query = supabase
    .from('products')
    .select(PRODUCT_WITH_BUSINESS_SELECT, { count: 'exact' })

  if (status !== 'all') {
    query = query.eq('status', status)
  }

  if (cardType !== 'all') {
    query = query.eq('card_type', cardType)
  }

  if (cleanSearch) {
    const safeTerm = cleanSearch.replace(/[,()]/g, ' ').trim()
    if (safeTerm) {
      const orParts = [
        `product_code.ilike.%${safeTerm}%`,
        `display_code.ilike.%${safeTerm}%`,
      ]
      if (matchedBusinessIds.length > 0) {
        orParts.push(`business_id.in.(${matchedBusinessIds.join(',')})`)
      }
      query = query.or(orParts.join(','))
    }
  }

  const { data, count, error } = await query
    .order('product_code', { ascending: true })
    .range(from, to)

  if (error) {
    throw new Error(`Envanter yüklenemedi: ${error.message}`)
  }

  return {
    items: (data as unknown as Product[]) || [],
    totalCount: count ?? 0,
  }
}

export async function listUnassignedProducts(
  supabase: SupabaseClient,
  search = '',
  limit = 60
): Promise<Product[]> {
  let req = supabase
    .from('products')
    .select(
      'id, product_code, display_code, card_type, target_url, card_payload, nfc_type, status, business_id, activated_at, created_at'
    )
    .eq('status', 'unassigned')
    .order('product_code', { ascending: true })
    .limit(limit)

  const trimmed = search.trim()
  if (trimmed) {
    const safeTerm = trimmed.replace(/[,()]/g, ' ').trim()
    if (safeTerm) {
      req = req.or(
        `product_code.ilike.%${safeTerm}%,display_code.ilike.%${safeTerm}%`
      )
    }
  }

  const { data, error } = await req
  if (error) {
    throw new Error(`Boşta kartlar yüklenemedi: ${error.message}`)
  }
  return (data as unknown as Product[]) || []
}

export async function listProductsForPrint(
  supabase: SupabaseClient,
  ids?: string[]
): Promise<Product[]> {
  if (ids && ids.length > 0) {
    const collected: Product[] = []
    for (let i = 0; i < ids.length; i += 200) {
      const slice = ids.slice(i, i + 200)
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_PRINT_SELECT)
        .in('id', slice)
        .order('product_code', { ascending: true })

      if (error) {
        throw new Error(`Seçili kartlar yüklenemedi: ${error.message}`)
      }
      if (data) collected.push(...(data as unknown as Product[]))
    }
    return collected
  }

  const all: Product[] = []
  const step = 1000
  for (let offset = 0; offset < 10000; offset += step) {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_PRINT_SELECT)
      .order('product_code', { ascending: true })
      .range(offset, offset + step - 1)

    if (error) {
      throw new Error(`Baskı listesi yüklenemedi: ${error.message}`)
    }
    if (!data || data.length === 0) break
    all.push(...(data as unknown as Product[]))
    if (data.length < step) break
  }
  return all
}

export async function listProductsByBusinessId(
  supabase: SupabaseClient,
  businessId: string
): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select(
      'id, product_code, display_code, card_type, target_url, card_payload, nfc_type, status, business_id, activated_at, created_at'
    )
    .eq('business_id', businessId)
    .order('product_code', { ascending: true })

  if (error) {
    throw new Error(`İşletme kartları yüklenemedi: ${error.message}`)
  }
  return (data as unknown as Product[]) || []
}

export async function getHighestProductCodeNumber(
  supabase: SupabaseClient
): Promise<number> {
  const { data } = await supabase
    .from('products')
    .select('product_code')
    .order('product_code', { ascending: false })
    .limit(1)

  if (data && data.length > 0) {
    const parsed = parseInt(String(data[0].product_code).replace(/\D/g, ''), 10)
    if (!isNaN(parsed) && parsed > 0) {
      return parsed
    }
  }
  return 0
}

export async function findExistingProductCodes(
  supabase: SupabaseClient,
  codes: string[]
): Promise<Set<string>> {
  const existingSet = new Set<string>()
  for (let i = 0; i < codes.length; i += 500) {
    const slice = codes.slice(i, i + 500)
    const { data, error } = await supabase
      .from('products')
      .select('product_code')
      .in('product_code', slice)

    if (error) {
      throw new Error(`Mevcut kod kontrolü başarısız: ${error.message}`)
    }
    if (data) {
      for (const r of data as { product_code: string }[]) {
        existingSet.add(r.product_code)
      }
    }
  }
  return existingSet
}

export async function insertProductBatch(
  supabase: SupabaseClient,
  rows: ProductBatchInsertRow[],
  chunkSize = 100
): Promise<number> {
  let inserted = 0
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize)
    const { error } = await supabase.from('products').insert(chunk)
    if (error) {
      throw new Error(
        `Toplu ekleme hatası (${inserted} kart eklendi): ${error.message}`
      )
    }
    inserted += chunk.length
  }
  return inserted
}

export async function updateProductById(
  supabase: SupabaseClient,
  id: string,
  patch: ProductPatchData
): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .update(patch)
    .eq('id', id)
    .select(PRODUCT_WITH_BUSINESS_SELECT)
    .single()

  if (error || !data) {
    throw new Error(`Kart kaydedilemedi: ${error?.message || 'Bilinmeyen hata'}`)
  }
  return data as unknown as Product
}

export async function bulkActivateProducts(
  supabase: SupabaseClient,
  ids: string[]
): Promise<string[]> {
  const { data, error } = await supabase
    .from('products')
    .update({ status: 'active' })
    .in('id', ids)
    .or('business_id.not.is.null,target_url.not.is.null')
    .select('id')

  if (error) {
    throw new Error(`Toplu aktifleştirme hatası: ${error.message}`)
  }
  return ((data as { id: string }[]) || []).map((r) => r.id)
}

export async function bulkDisableProducts(
  supabase: SupabaseClient,
  ids: string[]
): Promise<string[]> {
  const { error } = await supabase
    .from('products')
    .update({ status: 'disabled' })
    .in('id', ids)

  if (error) {
    throw new Error(`Toplu pasife alma hatası: ${error.message}`)
  }
  return ids
}

export async function bulkAssignProductsToBusiness(
  supabase: SupabaseClient,
  ids: string[],
  businessId: string,
  activatedAt: string
): Promise<string[]> {
  const { error } = await supabase
    .from('products')
    .update({
      business_id: businessId,
      status: 'active',
      activated_at: activatedAt,
    })
    .in('id', ids)

  if (error) {
    throw new Error(`Kartlar atanamadı: ${error.message}`)
  }
  return ids
}

export async function syncBusinessGoogleReviewUrlOnProducts(
  supabase: SupabaseClient,
  businessId: string,
  googleReviewUrl: string
): Promise<void> {
  await supabase
    .from('products')
    .update({ target_url: googleReviewUrl })
    .eq('business_id', businessId)
    .eq('card_type', 'google_review')
}
