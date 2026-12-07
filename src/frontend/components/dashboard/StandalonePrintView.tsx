'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ROUTES } from '@shared/constants'
import type { Product } from '@shared/types'
import { apiClient } from '@frontend/services/api-client'
import ThemeToggle from '@frontend/components/ui/ThemeToggle'
import PrintExportModal from './PrintExportModal'
import { ArrowLeft, Loader2 } from 'lucide-react'

export default function StandalonePrintView() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    apiClient.products
      .listForPrint()
      .then((res) => {
        if (active) setProducts(res.items)
      })
      .catch(() => {
        if (active) setProducts([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] p-4 sm:p-8 space-y-4 transition-colors duration-200">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <Link
          href={ROUTES.DASHBOARD}
          className="inline-flex items-center gap-2 text-xs text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 px-3.5 py-2 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Dashboard&apos;a Dön</span>
        </Link>
        <ThemeToggle />
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-[#6e6e73] dark:text-zinc-400">
          <Loader2 className="w-6 h-6 animate-spin text-[#10b981]" />
          <span className="text-xs">Ürün listesi yükleniyor...</span>
        </div>
      ) : (
        <div className="max-w-5xl mx-auto">
          <PrintExportModal
            isOpen={true}
            onClose={() => {}}
            products={products}
            standalone={true}
          />
        </div>
      )}
    </div>
  )
}
