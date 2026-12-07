export type NfcType = 'standard' | 'anti_metal'
export type ProductStatus = 'unassigned' | 'active' | 'disabled'
export type ScanSource = 'qr' | 'nfc' | 'unknown'
export type CardType =
  | 'google_review'
  | 'instagram'
  | 'whatsapp'
  | 'iban'
  | 'sahibinden'
  | 'multi_link'

export type DirectCardType =
  | 'google_review'
  | 'instagram'
  | 'whatsapp'
  | 'sahibinden'

export type InteractiveCardType = 'iban' | 'multi_link'

export type CardTypeBreakdown = Record<CardType, number>

export interface MultiLinkGoogleItem {
  enabled: boolean
  url: string
  label?: string
}

export interface MultiLinkInstagramItem {
  enabled: boolean
  input?: string
  url: string
  label?: string
}

export interface MultiLinkWhatsAppItem {
  enabled: boolean
  phone?: string
  message?: string
  url: string
  label?: string
}

export interface MultiLinkSahibindenItem {
  enabled: boolean
  url: string
  label?: string
}

export interface MultiLinkIbanItem {
  enabled: boolean
  account_holder: string
  bank_name: string
  iban: string
  note?: string
}

export interface CardPayload {
  // Instagram metadata
  instagram_username?: string
  // WhatsApp metadata
  whatsapp_phone?: string
  whatsapp_message?: string
  // IBAN metadata
  account_holder?: string
  bank_name?: string
  iban?: string
  note?: string
  // Sahibinden metadata
  sahibinden_url?: string
  // Multi-link profile & active links
  title?: string
  subtitle?: string
  links?: {
    google_review?: MultiLinkGoogleItem
    instagram?: MultiLinkInstagramItem
    whatsapp?: MultiLinkWhatsAppItem
    sahibinden?: MultiLinkSahibindenItem
    iban?: MultiLinkIbanItem
  }
}

export interface Business {
  id: string
  business_name: string
  google_review_url: string | null
  city: string | null
  notes: string | null
  access_token?: string | null
  created_at: string
}

export interface Product {
  id: string
  product_code: string
  display_code: string
  nfc_type: NfcType
  status: ProductStatus
  card_type: CardType
  target_url: string | null
  card_payload: CardPayload | null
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
    card_type?: CardType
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
  card_type_breakdown: CardTypeBreakdown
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
  card_type_counts: CardTypeBreakdown
}

export interface TopBusinessStat extends BusinessDirectoryStat {
  name: string
  city: string
}

export interface ProductScanCounts {
  qr: number
  nfc: number
  total: number
}

export interface ProductScanSummary extends ProductScanCounts {
  lastActivity: string | null
}

export interface AnalyticsOverviewData {
  metrics: DashboardMetrics
  dailyScans: DailyScanPoint[]
  recentScans: ScanEvent[]
  topBusinesses: TopBusinessStat[]
}

export interface PaginatedProductsData {
  items: Product[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  scanCounts: Record<string, ProductScanCounts>
}

export interface ProductDetailData {
  product: Product
  scanSummary: ProductScanSummary
}

export interface CreateBatchProductsInput {
  startNum: number
  count: number
  cardType: CardType
  nfcType: NfcType
}

export interface CreateBatchProductsResult {
  insertedCount: number
  skippedCount: number
  firstDisplayCode: string | null
  lastDisplayCode: string | null
}

export interface NewBusinessPayload {
  business_name: string
  google_review_url?: string | null
  city?: string | null
  notes?: string | null
}

export interface UpdateProductInput {
  status?: ProductStatus
  card_type?: CardType
  nfc_type?: NfcType
  target_url?: string | null
  card_payload?: CardPayload | null
  business_id?: string | null
  activated_at?: string | null
  new_business?: NewBusinessPayload
}

export interface UpdateProductResult {
  product: Product
  createdBusiness?: Business
}

export type BulkProductActionInput =
  | {
      action: 'activate' | 'disable'
      ids: string[]
    }
  | {
      action: 'assign_business'
      ids: string[]
      business_id?: string
      new_business?: NewBusinessPayload
    }

export interface BulkProductActionResult {
  updatedCount: number
  updatedIds: string[]
  createdBusiness?: Business
}

export interface BusinessesListData {
  items: Business[]
  statsMap?: Record<string, BusinessDirectoryStat>
}

export interface UpdateBusinessInput {
  business_name?: string
  google_review_url?: string | null
  city?: string | null
  notes?: string | null
  regenerate_token?: boolean
}

export interface PortalProductStat {
  total: number
  qr: number
  nfc: number
  lastScanAt: string | null
}

export interface PortalScanItem {
  id: string
  product_id: string
  source: ScanSource
  created_at: string
}

export interface PortalOverviewData {
  business: Business
  products: Product[]
  totalScans: number
  qrScans: number
  nfcScans: number
  activeCardsCount: number
  perProductStats: Record<string, PortalProductStat>
  recentScans: PortalScanItem[]
}

export function createEmptyCardTypeBreakdown(): CardTypeBreakdown {
  return {
    google_review: 0,
    instagram: 0,
    whatsapp: 0,
    iban: 0,
    sahibinden: 0,
    multi_link: 0,
  }
}

export function createEmptyDashboardMetrics(): DashboardMetrics {
  return {
    total_products: 0,
    active_products: 0,
    unassigned_products: 0,
    disabled_products: 0,
    total_scans: 0,
    qr_scans: 0,
    nfc_scans: 0,
    card_type_breakdown: createEmptyCardTypeBreakdown(),
  }
}

export function getProductBusiness(product: Product): Business | null {
  if (!product.businesses) return null
  if (Array.isArray(product.businesses)) {
    return product.businesses[0] || null
  }
  return product.businesses
}
