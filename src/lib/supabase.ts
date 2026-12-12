import type { SupabaseClient } from '@supabase/supabase-js'

// The club's Supabase backend (the same tables houseofideas.club uses: events, workshops, formations, reviews,
// tutors, guests, sponsors, applicants, eventapplicants, newsletter). Configured through Vite environment variables;
// without them the site reads its content snapshot and the forms say they are offline instead of failing silently.
// The client library is only downloaded when it is configured and first needed.

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = !!(url && key)

let client: Promise<SupabaseClient | null> | null = null
export function getSupabase() {
  if (!isConfigured) return Promise.resolve(null)
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url!, key!, { auth: { persistSession: false } }))
  return client
}
