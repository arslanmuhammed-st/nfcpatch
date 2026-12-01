import React from 'react'
import { ProductStatus } from '@/types/database'

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

export function StatusBadge({ status }: { status: ProductStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] dark:bg-emerald-400 animate-pulse" />
        Aktif
      </span>
    )
  }
  if (status === 'unassigned') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 dark:bg-[#f59e0b]/10 text-amber-700 dark:text-[#f59e0b] border border-amber-200/80 dark:border-[#f59e0b]/25">
        <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
        Boşta
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-500/20">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400" />
      Pasif
    </span>
  )
}
