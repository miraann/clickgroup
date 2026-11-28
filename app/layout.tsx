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
// Admin → Home → Brand & Logo. Uploads get a unique filename, so the URLs change
// with the logo and browsers don't keep showing the old one. When no logo is
// set, /icon.png (favicon) and /logo.jpg (share image) are the fallbacks.
export async function generateMetadata(): Promise<Metadata> {
  const { logo_url } = await getSiteSettings()
  const icon = logo_url || '/icon.png'
  return {
    ...baseMetadata,
    icons: { icon, shortcut: icon, apple: icon },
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
