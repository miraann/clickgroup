import { createHash } from 'node:crypto'

// /api/favicon is cached for a year under its ?v= URL. v hashes the logo URL
// and this version, so bump the version whenever the route draws the icon
// differently, or browsers and the CDN keep showing the old one.
const FAVICON_STYLE_VERSION = 2 // 2: yellow ring

export function roundFaviconUrl(logoUrl: string): string {
  const v = createHash('sha1').update(`${FAVICON_STYLE_VERSION}:${logoUrl}`).digest('hex').slice(0, 10)
  return `/api/favicon?v=${v}`
}
