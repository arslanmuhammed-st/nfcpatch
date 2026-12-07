import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { getServerEnv } from '../config/env'
import {
  createSupabaseBearerClient,
  createSupabaseServerClient,
} from '../config/supabase-server'
import { apiError } from '../http/response'

export type AuthMode = 'bearer' | 'cookie'

export type RequireAuthResult =
  | {
      authenticated: true
      user: User
      supabase: SupabaseClient
      authMode: AuthMode
    }
  | {
      authenticated: false
      response: NextResponse
    }

function extractBearerToken(request: NextRequest): string | null {
  const header = request.headers.get('authorization') || ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  if (!match) return null
  const token = match[1].trim()
  return token.length > 0 ? token : null
}

/**
 * Unified API authentication guard supporting:
 * 1. Authorization: Bearer <jwt> (Future React Native / mobile clients)
 * 2. Supabase SSR cookie session (Web dashboard)
 */
export async function requireAuth(request: NextRequest): Promise<RequireAuthResult> {
  const bearerToken = extractBearerToken(request)

  if (bearerToken) {
    const supabase = createSupabaseBearerClient(bearerToken)
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(bearerToken)

    if (error || !user) {
      return {
        authenticated: false,
        response: apiError(
          'Geçersiz veya süresi dolmuş oturum belirteci.',
          401,
          'UNAUTHORIZED'
        ),
      }
    }

    return {
      authenticated: true,
      user,
      supabase,
      authMode: 'bearer',
    }
  }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return {
      authenticated: false,
      response: apiError(
        'Bu işlem için yönetici girişi gereklidir.',
        401,
        'UNAUTHORIZED'
      ),
    }
  }

  return {
    authenticated: true,
    user,
    supabase,
    authMode: 'cookie',
  }
}

/**
 * Middleware session refresher & route protector for /dashboard/* and /login.
 */
export async function updateAuthSession(request: NextRequest): Promise<NextResponse> {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const { supabaseUrl, supabaseAnonKey } = getServerEnv()

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        )
        supabaseResponse = NextResponse.next({
          request,
        })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        )
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user && request.nextUrl.pathname.startsWith('/dashboard')) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (user && request.nextUrl.pathname === '/login') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
