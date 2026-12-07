import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseJsClient, type SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { getServerEnv } from './env'

/**
 * Cookie-based Supabase server client for Next.js App Router pages & web API requests.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies()
  const { supabaseUrl, supabaseAnonKey } = getServerEnv()

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // Called from a Server Component — middleware refreshes sessions.
        }
      },
    },
  })
}

/**
 * Stateless Bearer-JWT Supabase client for future React Native / mobile API clients.
 * Runs all queries & SECURITY INVOKER RPCs under the caller's authenticated JWT.
 */
export function createSupabaseBearerClient(accessToken: string): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = getServerEnv()

  return createSupabaseJsClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  })
}

/**
 * Lightweight stateless anon client for public endpoints (/r/[code], /c/[code], /b/[token], /api/v1/portal/[token]).
 */
export function createSupabasePublicClient(): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = getServerEnv()

  return createSupabaseJsClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
