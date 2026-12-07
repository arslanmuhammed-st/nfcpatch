import { createBrowserClient } from '@supabase/ssr'

/**
 * Browser-only Supabase client used strictly for client-side Auth session sign-in / sign-out.
 * All application data CRUD & analytics consume `/api/v1/*` through `@frontend/services/api-client`.
 */
export function createBrowserSupabaseClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
