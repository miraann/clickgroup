import { ImageResponse } from 'next/og'
import { createClient } from '@supabase/supabase-js'

// Round (circle-cropped) favicon made from the logo in Admin → Home → Brand & Logo.
// The root layout links it as /api/favicon?v=<hash of the logo URL>, so every
// logo gets its own URL and the PNG can be cached for a long time.

const SIZE = 96 // a multiple of 48px, as Google Search asks; browsers scale it down for tabs
const FALLBACK = '/icon.png'

// A cookieless client on purpose: the cookie-based server client can refresh an
// admin's session and attach Set-Cookie, which must never end up on a publicly
// cached image.
async function getLogoUrl(): Promise<string> {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    )
    const { data } = await supabase.from('site_settings').select('logo_url').eq('id', 1).single()
    return data?.logo_url || FALLBACK
  } catch {
    return FALLBACK
  }
}

export async function GET(request: Request) {
  const src = new URL(await getLogoUrl(), request.url)
  try {
    const res = await fetch(src)
    const type = res.headers.get('content-type')?.split(';')[0].trim() ?? ''
    if (!res.ok || !type.startsWith('image/')) throw new Error(`logo fetch: ${res.status} ${type}`)
    const dataUri = `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`

    const png = await new ImageResponse(
      <img src={dataUri} width={SIZE} height={SIZE} style={{ borderRadius: '50%', objectFit: 'cover' }} />,
      { width: SIZE, height: SIZE },
    ).arrayBuffer()

    const versioned = new URL(request.url).searchParams.has('v')
    return new Response(png, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
      },
    })
  } catch {
    // Logo unreachable or in a format the renderer can't draw: use it square.
    return Response.redirect(src, 307)
  }
}
