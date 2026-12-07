import type { SupabaseClient } from '@supabase/supabase-js'
import {
  AnalyticsOverviewData,
  TopBusinessStat,
  createEmptyCardTypeBreakdown,
} from '@shared/types'
import {
  getDailyScanBreakdown,
  getDashboardMetrics,
  getRecentScans,
} from '../repositories/analytics.repository'
import {
  getBusinessDirectoryStats,
  listAllBusinesses,
} from '../repositories/business.repository'

export async function getAnalyticsOverview(
  supabase: SupabaseClient,
  days: 7 | 30 = 7
): Promise<AnalyticsOverviewData> {
  const [metrics, dailyScans, recentScans, businesses, dirStats] =
    await Promise.all([
      getDashboardMetrics(supabase),
      getDailyScanBreakdown(supabase, days),
      getRecentScans(supabase, 10),
      listAllBusinesses(supabase),
      getBusinessDirectoryStats(supabase),
    ])

  const bizById = new Map(businesses.map((b) => [b.id, b]))
  const topBusinesses: TopBusinessStat[] = Object.values(dirStats)
    .map((stat) => {
      const match = bizById.get(stat.business_id)
      return {
        ...stat,
        card_type_counts: stat.card_type_counts || createEmptyCardTypeBreakdown(),
        name: match?.business_name || '',
        city: match?.city || 'İzmir',
      }
    })
    .filter((item) => item.name.length > 0 && item.card_count > 0)
    .sort(
      (a, b) =>
        b.total_scans - a.total_scans ||
        b.active_card_count - a.active_card_count
    )
    .slice(0, 5)

  return {
    metrics,
    dailyScans,
    recentScans,
    topBusinesses,
  }
}
