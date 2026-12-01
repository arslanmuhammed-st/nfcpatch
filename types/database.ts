export type NfcType = 'standard' | 'anti_metal'
export type ProductStatus = 'unassigned' | 'active' | 'disabled'
export type ScanSource = 'qr' | 'nfc' | 'unknown'

export interface Business {
  id: string
  business_name: string
  google_review_url: string
  city: string | null
  notes: string | null
  created_at: string
}

export interface Product {
  id: string
  product_code: string
  display_code: string
  nfc_type: NfcType
  status: ProductStatus
  business_id: string | null
  activated_at: string | null
  created_at: string
  businesses?: Business | Business[] | null
}

export interface ScanEvent {
  id: string
  product_id: string
  source: ScanSource
  user_agent: string | null
  created_at: string
  products?: {
    id: string
    product_code: string
    display_code: string
    business_id: string | null
    businesses?:
      | {
          id: string
          business_name: string
        }
      | { id: string; business_name: string }[]
      | null
  } | null
}

export interface DashboardMetrics {
  total_products: number
  active_products: number
  unassigned_products: number
  disabled_products: number
  total_scans: number
  qr_scans: number
  nfc_scans: number
}

export interface DailyScanPoint {
  date: string
  label: string
  qr: number
  nfc: number
  unknown: number
  total: number
}

export interface BusinessDirectoryStat {
  business_id: string
  card_count: number
  active_card_count: number
  total_scans: number
  qr_scans: number
  nfc_scans: number
}

export function getProductBusiness(product: Product): Business | null {
  if (!product.businesses) return null
  if (Array.isArray(product.businesses)) {
    return product.businesses[0] || null
  }
  return product.businesses
}
