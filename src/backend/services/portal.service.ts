import type { PortalOverviewData, Product } from '@shared/types'
import { createSupabasePublicClient } from '../config/supabase-server'
import { getPortalScansForProducts } from '../repositories/analytics.repository'
import { findBusinessByAccessToken } from '../repositories/business.repository'
import { listProductsByBusinessId } from '../repositories/product.repository'

/**
 * Aggregates public read-only stats for the customer business portal (/b/[token] & /api/v1/portal/[token]).
 */
export async function getPortalOverviewByToken(
  token: string
): Promise<PortalOverviewData | null> {
  const cleanToken = (token || '').trim()
  if (!cleanToken) return null

  const supabase = createSupabasePublicClient()
  const business = await findBusinessByAccessToken(supabase, cleanToken)
  if (!business) return null

  const rawProducts = await listProductsByBusinessId(supabase, business.id)
  const products: Product[] = rawProducts.map((p) => ({
    ...p,
    businesses: business,
  }))

  const productIds = products.map((p) => p.id)
  const scans = await getPortalScansForProducts(supabase, productIds)
  const activeCardsCount = products.filter((p) => p.status === 'active').length

  return {
    business,
    products,
    totalScans: scans.totalScans,
    qrScans: scans.qrScans,
    nfcScans: scans.nfcScans,
    activeCardsCount,
    perProductStats: scans.perProductStats,
    recentScans: scans.recentScans,
  }
}
