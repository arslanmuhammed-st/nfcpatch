import { NextResponse } from 'next/server'
import type { ApiResponse } from '@shared/types'

export class ServiceError extends Error {
  public readonly statusCode: number
  public readonly code: string

  constructor(message: string, statusCode = 400, code = 'BAD_REQUEST') {
    super(message)
    this.name = 'ServiceError'
    this.statusCode = statusCode
    this.code = code
  }
}

export function apiOk<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  const res = NextResponse.json<ApiResponse<T>>({ ok: true, data }, { status })
  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
  return res
}

export function apiError(
  message: string,
  status = 400,
  code = 'ERROR'
): NextResponse<ApiResponse<never>> {
  const res = NextResponse.json<ApiResponse<never>>(
    { ok: false, error: { code, message } },
    { status }
  )
  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
  return res
}

export function handleRouteError(err: unknown): NextResponse<ApiResponse<never>> {
  if (err instanceof ServiceError) {
    return apiError(err.message, err.statusCode, err.code)
  }
  const message =
    err instanceof Error ? err.message : 'Beklenmeyen bir sunucu hatası oluştu.'
  return apiError(message, 500, 'INTERNAL_ERROR')
}
