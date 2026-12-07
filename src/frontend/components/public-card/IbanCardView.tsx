'use client'

import { Landmark } from 'lucide-react'
import type { CardPayload } from '@shared/types'
import { IbanCopyBlock, PublicCardShell } from './CardShell'

export interface IbanCardViewProps {
  displayCode: string
  businessName: string | null
  businessCity: string | null
  payload: CardPayload
}

export default function IbanCardView({
  displayCode,
  businessName,
  businessCity,
  payload,
}: IbanCardViewProps) {
  const headerTitle =
    businessName || payload.account_holder?.trim() || 'IBAN Hızlı Ödeme'
  const headerSubtitle = businessCity
    ? `${businessCity} · Güvenli Ödeme Bilgileri`
    : 'Tek dokunuşla IBAN kopyalayın'

  return (
    <PublicCardShell
      displayCode={displayCode}
      headerTitle={headerTitle}
      headerSubtitle={headerSubtitle}
      icon={<Landmark className="w-7 h-7" />}
    >
      <IbanCopyBlock
        bankName={payload.bank_name}
        accountHolder={payload.account_holder}
        iban={payload.iban}
        note={payload.note}
      />
    </PublicCardShell>
  )
}
