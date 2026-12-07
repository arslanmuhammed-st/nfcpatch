import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { ROUTES } from '@shared/constants'
import { resolveInteractiveCard } from '@backend/services/redirect.service'
import IbanCardView from '@frontend/components/public-card/IbanCardView'
import MultiLinkCardView from '@frontend/components/public-card/MultiLinkCardView'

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
  const resolution = await resolveInteractiveCard(code)

  if (resolution.kind === 'inactive') {
    redirect(ROUTES.INACTIVE)
  }

  if (resolution.kind === 'redirect') {
    redirect(resolution.url)
  }

  if (resolution.cardType === 'iban') {
    return (
      <IbanCardView
        displayCode={resolution.displayCode}
        businessName={resolution.businessName}
        businessCity={resolution.businessCity}
        payload={resolution.payload}
      />
    )
  }

  return (
    <MultiLinkCardView
      displayCode={resolution.displayCode}
      businessName={resolution.businessName}
      businessCity={resolution.businessCity}
      payload={resolution.payload}
    />
  )
}
