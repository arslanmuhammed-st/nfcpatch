'use client'

import React from 'react'
import { Building2, Zap, Power, Printer } from 'lucide-react'

interface BulkActionBarProps {
  selectedCount: number
  disabled?: boolean
  onClear: () => void
  onOpenAssign: () => void
  onActivate: () => void
  onDisable: () => void
  onPrint: () => void
}

const BulkActionBar = React.memo(function BulkActionBar({
  selectedCount,
  disabled = false,
  onClear,
  onOpenAssign,
  onActivate,
  onDisable,
  onPrint,
}: BulkActionBarProps) {
  if (selectedCount === 0) return null

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-4xl bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-xl border border-black/[0.12] dark:border-white/[0.12] rounded-2xl px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2">
        <span className="px-2.5 py-0.5 rounded-full bg-[#10b981] text-white dark:text-zinc-950 text-xs font-bold font-mono tabular-nums">
          {selectedCount}
        </span>
        <span className="text-xs font-semibold text-[#111114] dark:text-[#fafafa]">
          Kart Seçili
        </span>
        <button
          type="button"
          onClick={onClear}
          className="text-xs text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-[#fafafa] underline cursor-pointer"
        >
          Temizle
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={onOpenAssign}
          className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>İşletmeye Ata</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={onActivate}
          className="inline-flex items-center gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-50 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 font-medium px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Aktifleştir</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={onDisable}
          className="inline-flex items-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-50 text-rose-700 dark:text-rose-300 border border-rose-500/25 font-medium px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
        >
          <Power className="w-3.5 h-3.5" />
          <span>Pasife Al</span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1.5 bg-black/[0.04] dark:bg-[#09090b] hover:bg-black/[0.08] dark:hover:bg-white/[0.08] text-[#111114] dark:text-[#fafafa] border border-black/[0.09] dark:border-white/[0.09] font-medium px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5 text-emerald-500" />
          <span>PDF İndir</span>
        </button>
      </div>
    </div>
  )
})

export default BulkActionBar
