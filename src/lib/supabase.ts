import type { SupabaseClient } from '@supabase/supabase-js'

// The club's Supabase backend (the same tables houseofideas.club uses: events, workshops, formations, reviews,
// tutors, guests, sponsors, applicants, eventapplicants, newsletter). Reads Vite env overrides when set and falls
// back to the club's public Supabase URL and publishable key so any deployment connects automatically.
// The client library is only downloaded when first needed.

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://uptlgxgakoqfrztnfwok.supabase.co'
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'sb_publishable_MbVc5SYas_OkK0bzsrC0Lw_6LGNhz9e'

export const isConfigured = !!(url && key)

let client: Promise<SupabaseClient | null> | null = null
export function getSupabase() {
  if (!isConfigured) return Promise.resolve(null)
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url!, key!, { auth: { persistSession: false } }))
  return client
}
