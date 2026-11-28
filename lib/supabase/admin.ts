import { createClient } from '@supabase/supabase-js'

// Server-only Supabase client with the service role key. It bypasses RLS, so
// import it only from route handlers and server components — never from a
// 'use client' file. The key has no NEXT_PUBLIC_ prefix, so Next.js never
// sends it to the browser.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
