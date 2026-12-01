import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/utils/supabase/server'
import InteractiveCardClient from '@/components/InteractiveCardClient'
import { CardPayload } from '@/types/database'
import { getSafeCardType, normalizeSafeHttpUrl } from '@/utils/cards'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>
}): Promise<Metadata> {
  const { code } = await params
  return {
    title: `NFCPATCH Kart ${code} — Akıllı Dijital Kart`,
    description: 'NFCPATCH akıllı NFC & QR dijital kart ekranı',
  }
}

export default async function InteractiveCardPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  const cleanCode = (code || '').trim()

  if (!cleanCode) {
    redirect('/inactive')
  }

  const supabase = await createClient()

  const { data: product, error } = await supabase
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
    .eq('product_code', cleanCode)
    .maybeSingle()

  if (error || !product || product.status !== 'active') {
    redirect('/inactive')
  }

  const cardType = getSafeCardType(product.card_type)
  const businessData = Array.isArray(product.businesses)
    ? product.businesses[0]
    : product.businesses

  // If someone visits /c/[code] for a direct redirect card, send them straight to its target URL
  if (cardType !== 'iban' && cardType !== 'multi_link') {
    const target =
      normalizeSafeHttpUrl(product.target_url) ||
      normalizeSafeHttpUrl(businessData?.google_review_url)
    if (target) {
      redirect(target)
    }
    redirect('/inactive')
  }

  const payload = ((product.card_payload as CardPayload | null) || {}) as CardPayload

  return (
    <InteractiveCardClient
      displayCode={product.display_code}
      cardType={cardType}
      businessName={businessData?.business_name || null}
      businessCity={businessData?.city || null}
      payload={payload}
    />
  )
}
