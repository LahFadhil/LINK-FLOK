import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '@fontsource-variable/plus-jakarta-sans'
import './globals.css'

const site = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:5174')

export const metadata: Metadata = { metadataBase: new URL(site), icons: { icon: '/favicon.svg' } }
export const viewport: Viewport = { themeColor: '#0B3B8C' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="bg-surface-soft text-ink antialiased">{children}</body>
    </html>
  )
}
