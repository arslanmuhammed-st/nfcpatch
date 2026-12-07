import type { Metadata } from 'next'
import { getPortalOverviewByToken } from '@backend/services/portal.service'
import BusinessPortalView, {
  InvalidPortalTokenView,
} from '@frontend/components/portal/BusinessPortalView'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'NFCPATCH — İşletme Performans Paneli',
  description:
    'NFCPATCH akıllı NFC & QR kartlarınızın canlı okutma ve performans paneli',
}

export default async function BusinessPortalPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const data = await getPortalOverviewByToken(token)

  if (!data) {
    return <InvalidPortalTokenView />
  }

  return <BusinessPortalView data={data} />
}
