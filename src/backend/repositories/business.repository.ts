import type { SupabaseClient } from '@supabase/supabase-js'
import { ALL_CARD_TYPES } from '@shared/constants'
import {
  Business,
  BusinessDirectoryStat,
  CardTypeBreakdown,
  NewBusinessPayload,
  createEmptyCardTypeBreakdown,
} from '@shared/types'
import { getSafeCardType } from '@shared/validators'

function parseCardTypeCounts(raw: unknown): CardTypeBreakdown {
  const counts = createEmptyCardTypeBreakdown()
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    for (const ct of ALL_CARD_TYPES) {
      counts[ct] = Number(obj[ct]) || 0
    }
  }
  return counts
}

export async function listAllBusinesses(
  supabase: SupabaseClient
): Promise<Business[]> {
  const { data, error } = await supabase
    .from('businesses')
    .select(
      'id, business_name, google_review_url, city, notes, access_token, created_at'
    )
    .order('business_name', { ascending: true })

  if (!error && data) {
    return data as Business[]
  }

  // Legacy schema fallback (pre-v2 without access_token column)
  const { data: legacy, error: legacyErr } = await supabase
    .from('businesses')
    .select('id, business_name, google_review_url, city, notes, created_at')
    .order('business_name', { ascending: true })

  if (legacyErr) {
    throw new Error(`İşletmeler yüklenemedi: ${legacyErr.message}`)
  }
  return (legacy as Business[]) || []
}

export async function findBusinessById(
  supabase: SupabaseClient,
  id: string
): Promise<Business | null> {
  const { data, error } = await supabase
    .from('businesses')
    .select(
      'id, business_name, google_review_url, city, notes, access_token, created_at'
    )
    .eq('id', id)
    .maybeSingle()

  if (error || !data) return null
  return data as Business
}

export async function findBusinessByAccessToken(
  supabase: SupabaseClient,
  token: string
): Promise<Business | null> {
  const { data, error } = await supabase
    .from('businesses')
    .select(
      'id, business_name, google_review_url, city, notes, access_token, created_at'
    )
    .eq('access_token', token)
    .maybeSingle()

  if (error || !data) return null
  return data as Business
}

export async function createBusinessRecord(
  supabase: SupabaseClient,
  input: NewBusinessPayload
): Promise<Business> {
  const { data, error } = await supabase
    .from('businesses')
    .insert({
      business_name: input.business_name,
      google_review_url: input.google_review_url ?? '',
      city: input.city || 'İzmir',
      notes: input.notes ?? null,
    })
    .select('*')
    .single()

  if (error || !data) {
    throw new Error(
      `İşletme kaydedilemedi: ${error?.message || 'Bilinmeyen hata'}`
    )
  }
  return data as Business
}

export async function updateBusinessRecord(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<{
    business_name: string
    google_review_url: string
    city: string
    notes: string | null
    access_token: string
  }>
): Promise<Business> {
  const { data, error } = await supabase
    .from('businesses')
    .update(patch)
    .eq('id', id)
    .select(
      'id, business_name, google_review_url, city, notes, access_token, created_at'
    )
    .single()

  if (error || !data) {
    throw new Error(
      `İşletme güncellenemedi: ${error?.message || 'Bilinmeyen hata'}`
    )
  }
  return data as Business
}

export async function getBusinessDirectoryStats(
  supabase: SupabaseClient
): Promise<Record<string, BusinessDirectoryStat>> {
  const rpcRes = await supabase.rpc('get_business_directory_stats')

  if (!rpcRes.error && Array.isArray(rpcRes.data)) {
    const next: Record<string, BusinessDirectoryStat> = {}
    let hasTypeCounts = false

    for (const row of rpcRes.data as {
      business_id: string
      card_count: number | string
      active_card_count: number | string
      total_scans: number | string
      qr_scans: number | string
      nfc_scans: number | string
      card_type_counts?: unknown
    }[]) {
      if (typeof row.card_type_counts !== 'undefined') {
        hasTypeCounts = true
      }
      next[row.business_id] = {
        business_id: row.business_id,
        card_count: Number(row.card_count) || 0,
        active_card_count: Number(row.active_card_count) || 0,
        total_scans: Number(row.total_scans) || 0,
        qr_scans: Number(row.qr_scans) || 0,
        nfc_scans: Number(row.nfc_scans) || 0,
        card_type_counts: parseCardTypeCounts(row.card_type_counts),
      }
    }

    if (!hasTypeCounts) {
      const { data: prods } = await supabase
        .from('products')
        .select('business_id, card_type')
        .not('business_id', 'is', null)
        .limit(5000)

      if (prods) {
        for (const p of prods as {
          business_id: string | null
          card_type?: string
        }[]) {
          if (!p.business_id || !next[p.business_id]) continue
          const ct = getSafeCardType(p.card_type)
          next[p.business_id].card_type_counts[ct] += 1
        }
      }
    }

    return next
  }

  // Fallback aggregation when RPC is unavailable
  const [prodsRes, scansRes] = await Promise.all([
    supabase
      .from('products')
      .select('id, business_id, status, card_type')
      .not('business_id', 'is', null)
      .limit(5000),
    supabase.from('scan_events').select('product_id, source').limit(5000),
  ])

  const prodToBiz = new Map<string, string>()
  const next: Record<string, BusinessDirectoryStat> = {}

  if (prodsRes.data) {
    for (const p of prodsRes.data as {
      id: string
      business_id: string | null
      status: string
      card_type?: string
    }[]) {
      if (!p.business_id) continue
      prodToBiz.set(p.id, p.business_id)
      if (!next[p.business_id]) {
        next[p.business_id] = {
          business_id: p.business_id,
          card_count: 0,
          active_card_count: 0,
          total_scans: 0,
          qr_scans: 0,
          nfc_scans: 0,
          card_type_counts: createEmptyCardTypeBreakdown(),
        }
      }
      next[p.business_id].card_count += 1
      if (p.status === 'active') {
        next[p.business_id].active_card_count += 1
      }
      const ct = getSafeCardType(p.card_type)
      next[p.business_id].card_type_counts[ct] += 1
    }
  }

  if (scansRes.data) {
    for (const s of scansRes.data as { product_id: string; source: string }[]) {
      const bId = prodToBiz.get(s.product_id)
      if (!bId || !next[bId]) continue
      next[bId].total_scans += 1
      if (s.source === 'qr') next[bId].qr_scans += 1
      if (s.source === 'nfc') next[bId].nfc_scans += 1
    }
  }

  return next
}
