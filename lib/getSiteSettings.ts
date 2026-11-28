import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { defaultSettings, type SiteSettings } from '@/lib/siteSettings'

// Server-only. Wrapped in cache() so the root layout's metadata (favicon) and
// the page share one Supabase query per request.
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const supabase = await createClient()
    const { data } = await supabase.from('site_settings').select('*').eq('id', 1).single()
    return (data as SiteSettings) ?? defaultSettings
  } catch {
    return defaultSettings
  }
})
