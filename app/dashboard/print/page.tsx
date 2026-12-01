'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/client'
import { Product } from '@/types/database'
import PrintExportModal from '@/components/PrintExportModal'
import ThemeToggle from '@/components/ThemeToggle'
import { ArrowLeft, Loader2 } from 'lucide-react'

export default function DashboardPrintPage() {
  const supabase = useMemo(() => createClient(), [])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const all: Product[] = []
      const step = 1000
      for (let offset = 0; offset < 10000; offset += step) {
        const { data } = await supabase
          .from('products')
          .select(
            'id, product_code, display_code, card_type, nfc_type, status, business_id, activated_at, created_at'
          )
          .order('product_code', { ascending: true })
          .range(offset, offset + step - 1)
        if (!data || data.length === 0) break
        all.push(...(data as unknown as Product[]))
        if (data.length < step) break
      }
      setProducts(all)
      setLoading(false)
    }
    load()
  }, [supabase])

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] p-4 sm:p-8 space-y-4 transition-colors duration-200">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <Link
          href="/dashboard"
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
