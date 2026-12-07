import { ROUTES } from '@shared/constants'
import type {
  AnalyticsOverviewData,
  ApiResponse,
  BulkProductActionInput,
  BulkProductActionResult,
  Business,
  BusinessesListData,
  CardType,
  CreateBatchProductsInput,
  CreateBatchProductsResult,
  NewBusinessPayload,
  PaginatedProductsData,
  PortalOverviewData,
  Product,
  ProductDetailData,
  ProductStatus,
  UpdateBusinessInput,
  UpdateProductInput,
  UpdateProductResult,
} from '@shared/types'

export class ApiClientError extends Error {
  public readonly status: number
  public readonly code: string

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  bearerToken?: string
}

async function apiRequest<T>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, bearerToken, headers, ...rest } = options
  const mergedHeaders = new Headers(headers)

  if (typeof body !== 'undefined' && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json')
  }
  if (bearerToken) {
    mergedHeaders.set('Authorization', `Bearer ${bearerToken}`)
  }

  const response = await fetch(url, {
    ...rest,
    headers: mergedHeaders,
    credentials: 'same-origin',
    cache: 'no-store',
    body: typeof body !== 'undefined' ? JSON.stringify(body) : undefined,
  })

  const payload = (await response
    .json()
    .catch(() => null)) as ApiResponse<T> | null

  if (!response.ok || !payload || !payload.ok) {
    const errMsg =
      payload && !payload.ok && payload.error?.message
        ? payload.error.message
        : `İstek başarısız oldu (${response.status})`
    const errCode =
      payload && !payload.ok && payload.error?.code
        ? payload.error.code
        : 'HTTP_ERROR'
    throw new ApiClientError(errMsg, response.status, errCode)
  }

  return payload.data
}

/**
 * Typed HTTP client targeting `/api/v1/*`.
 * Consumed by the web dashboard and designed with the exact same contract a future mobile app will use.
 */
export const apiClient = {
  products: {
    list(params: {
      page?: number
      pageSize?: number
      status?: 'all' | ProductStatus
      cardType?: 'all' | CardType
      search?: string
    }): Promise<PaginatedProductsData> {
      const sp = new URLSearchParams()
      if (params.page) sp.set('page', String(params.page))
      if (params.pageSize) sp.set('pageSize', String(params.pageSize))
      if (params.status && params.status !== 'all') sp.set('status', params.status)
      if (params.cardType && params.cardType !== 'all') {
        sp.set('cardType', params.cardType)
      }
      if (params.search?.trim()) sp.set('search', params.search.trim())

      const qs = sp.toString()
      return apiRequest<PaginatedProductsData>(
        qs ? `${ROUTES.API_V1.PRODUCTS}?${qs}` : ROUTES.API_V1.PRODUCTS
      )
    },

    listUnassigned(search = '', limit = 60): Promise<{ items: Product[] }> {
      const sp = new URLSearchParams({
        mode: 'unassigned',
        limit: String(limit),
      })
      if (search.trim()) sp.set('search', search.trim())
      return apiRequest<{ items: Product[] }>(
        `${ROUTES.API_V1.PRODUCTS}?${sp.toString()}`
      )
    },

    listForPrint(ids?: string[]): Promise<{ items: Product[] }> {
      const sp = new URLSearchParams()
      if (ids && ids.length > 0) {
        sp.set('ids', ids.join(','))
      } else {
        sp.set('all', 'true')
      }
      return apiRequest<{ items: Product[] }>(
        `${ROUTES.API_V1.PRODUCTS}?${sp.toString()}`
      )
    },

    getNextCode(): Promise<{ nextStart: number }> {
      return apiRequest<{ nextStart: number }>(
        `${ROUTES.API_V1.PRODUCTS}?mode=next-code`
      )
    },

    getById(id: string): Promise<ProductDetailData> {
      return apiRequest<ProductDetailData>(ROUTES.API_V1.PRODUCT_BY_ID(id))
    },

    createBatch(
      input: CreateBatchProductsInput
    ): Promise<CreateBatchProductsResult> {
      return apiRequest<CreateBatchProductsResult>(ROUTES.API_V1.PRODUCTS, {
        method: 'POST',
        body: input,
      })
    },

    update(
      id: string,
      input: UpdateProductInput
    ): Promise<UpdateProductResult> {
      return apiRequest<UpdateProductResult>(ROUTES.API_V1.PRODUCT_BY_ID(id), {
        method: 'PATCH',
        body: input,
      })
    },

    bulk(input: BulkProductActionInput): Promise<BulkProductActionResult> {
      return apiRequest<BulkProductActionResult>(ROUTES.API_V1.PRODUCTS_BULK, {
        method: 'POST',
        body: input,
      })
    },
  },

  businesses: {
    list(includeStats = false): Promise<BusinessesListData> {
      const url = includeStats
        ? `${ROUTES.API_V1.BUSINESSES}?includeStats=true`
        : ROUTES.API_V1.BUSINESSES
      return apiRequest<BusinessesListData>(url)
    },

    create(input: NewBusinessPayload): Promise<Business> {
      return apiRequest<Business>(ROUTES.API_V1.BUSINESSES, {
        method: 'POST',
        body: input,
      })
    },

    update(id: string, input: UpdateBusinessInput): Promise<Business> {
      return apiRequest<Business>(ROUTES.API_V1.BUSINESS_BY_ID(id), {
        method: 'PATCH',
        body: input,
      })
    },
  },

  analytics: {
    getOverview(days: 7 | 30 = 7): Promise<AnalyticsOverviewData> {
      return apiRequest<AnalyticsOverviewData>(
        `${ROUTES.API_V1.ANALYTICS_OVERVIEW}?days=${days}`
      )
    },
  },

  portal: {
    getByToken(token: string): Promise<PortalOverviewData> {
      return apiRequest<PortalOverviewData>(ROUTES.API_V1.PORTAL_BY_TOKEN(token))
    },
  },
}
