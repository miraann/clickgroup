import { createHash } from 'node:crypto'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import localFont from 'next/font/local'
import { getSiteSettings } from '@/lib/getSiteSettings'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const kurdishFont = localFont({
  src: './public/font/ku.otf',
  variable: '--font-ku',
  display: 'swap',
})

const baseMetadata: Metadata = {
  metadataBase: new URL('https://miranbarzanji.site'),
  title: 'Miran Barzanji | میران بەرزنجی — Technology Solutions',
  description:
    'Premium technology solutions for businesses — Digital Menu, Restaurant POS, Clinic Management, Mobile Apps & Web Development. Based in Kurdistan.',
  keywords: ['Miran Barzanji', 'میران بەرزنجی', 'Restaurant POS', 'Digital Menu', 'Clinic System', 'Kurdistan Technology'],
}

// The favicon and the social share image are the logo uploaded in
// Admin → Home → Brand & Logo. When no logo is set, /icon.png (favicon) and
// /logo.jpg (share image) are the fallbacks.
// The tab favicon is a round crop made by /api/favicon; its ?v= changes with the
// logo, so browsers don't keep showing the old one. The Apple touch icon stays
// square: iOS rounds it itself and would fill transparent corners with black.
export async function generateMetadata(): Promise<Metadata> {
  const { logo_url } = await getSiteSettings()
  const logo = logo_url || '/icon.png'
  const roundIcon = `/api/favicon?v=${createHash('sha1').update(logo).digest('hex').slice(0, 10)}`
  return {
    ...baseMetadata,
    icons: {
      icon: { url: roundIcon, type: 'image/png', sizes: '96x96' },
      shortcut: roundIcon,
      apple: logo,
    },
    openGraph: {
      title: 'Miran Barzanji | میران بەرزنجی',
      url: 'https://miranbarzanji.site',
      images: [logo_url || '/logo.jpg'],
      description: 'Premium IT solutions tailored for modern businesses.',
      type: 'website',
    },
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <head />
      <body className={`${inter.variable} ${kurdishFont.variable} font-sans bg-white text-slate-900 antialiased overflow-x-hidden`}>
        {children}
      </body>
    </html>
  )
}
