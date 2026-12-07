import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  Business,
  BusinessesListData,
  NewBusinessPayload,
  UpdateBusinessInput,
} from '@shared/types'
import { generateHexToken, normalizeUrl } from '@shared/validators'
import { ServiceError } from '../http/response'
import {
  createBusinessRecord,
  getBusinessDirectoryStats,
  listAllBusinesses,
  updateBusinessRecord,
} from '../repositories/business.repository'
import { syncBusinessGoogleReviewUrlOnProducts } from '../repositories/product.repository'

export async function listBusinesses(
  supabase: SupabaseClient,
  includeStats = false
): Promise<BusinessesListData> {
  if (!includeStats) {
    const items = await listAllBusinesses(supabase)
    return { items }
  }

  const [items, statsMap] = await Promise.all([
    listAllBusinesses(supabase),
    getBusinessDirectoryStats(supabase),
  ])

  return { items, statsMap }
}

export async function createBusiness(
  supabase: SupabaseClient,
  input: NewBusinessPayload
): Promise<Business> {
  const cleanName = (input.business_name || '').trim()
  if (!cleanName) {
    throw new ServiceError('İşletme adı zorunludur.', 400, 'VALIDATION_ERROR')
  }

  const rawUrl = (input.google_review_url || '').trim()

  return createBusinessRecord(supabase, {
    business_name: cleanName,
    google_review_url: rawUrl ? normalizeUrl(rawUrl) : '',
    city: (input.city || '').trim() || 'İzmir',
    notes: (input.notes || '').trim() || null,
  })
}

export async function updateBusiness(
  supabase: SupabaseClient,
  id: string,
  input: UpdateBusinessInput
): Promise<Business> {
  const patch: Partial<{
    business_name: string
    google_review_url: string
    city: string
    notes: string | null
    access_token: string
  }> = {}

  let normalizedGoogleUrl: string | undefined

  if (input.regenerate_token) {
    patch.access_token = generateHexToken(8)
  }

  if (typeof input.business_name !== 'undefined') {
    const cleanName = input.business_name.trim()
    if (!cleanName) {
      throw new ServiceError('İşletme adı zorunludur.', 400, 'VALIDATION_ERROR')
    }
    patch.business_name = cleanName
  }

  if (typeof input.google_review_url !== 'undefined') {
    const cleanUrl = (input.google_review_url || '').trim()
    normalizedGoogleUrl = cleanUrl ? normalizeUrl(cleanUrl) : ''
    patch.google_review_url = normalizedGoogleUrl
  }

  if (typeof input.city !== 'undefined') {
    patch.city = (input.city || '').trim() || 'İzmir'
  }

  if (typeof input.notes !== 'undefined') {
    patch.notes = input.notes ? input.notes.trim() : null
  }

  if (Object.keys(patch).length === 0) {
    throw new ServiceError('Güncellenecek alan belirtilmedi.', 400, 'VALIDATION_ERROR')
  }

  const updated = await updateBusinessRecord(supabase, id, patch)

  // Synchronize all google_review products belonging to this business when URL changes
  if (normalizedGoogleUrl) {
    await syncBusinessGoogleReviewUrlOnProducts(supabase, id, normalizedGoogleUrl)
  }

  return updated
}
