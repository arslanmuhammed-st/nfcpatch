import { createClient as createSupabaseJsClient, type SupabaseClient } from '@supabase/supabase-js'
import { getServerEnv } from './env'

export function hasServiceRoleKey(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
}

/**
 * Privileged service-role Supabase client (bypasses RLS).
 * Use ONLY for trusted server-side admin workflows when SUPABASE_SERVICE_ROLE_KEY is configured.
 */
export function createSupabaseAdminClient(): SupabaseClient {
  const { supabaseUrl, supabaseServiceRoleKey } = getServerEnv()

  if (!supabaseServiceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is not configured in the server environment.'
    )
  }

  return createSupabaseJsClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
