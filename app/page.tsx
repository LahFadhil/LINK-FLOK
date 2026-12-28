import type { Metadata } from 'next'
import PortalContent from '@/frontend/components/portal/PortalContent'
import RecordView from '@/frontend/components/portal/RecordView'
import ShareButton from '@/frontend/components/portal/ShareButton'
import { themeVars } from '@/frontend/lib/portal'
import { getPortal } from '@/backend/services/public'

// Selalu dirender dari database agar perubahan admin langsung tampil.
export const dynamic = 'force-dynamic'

const title = 'Floknet | Tautan dan media sosial resmi'
const description = 'Semua tautan resmi Floknet: WhatsApp, website, layanan sekolah digital, dan media sosial.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', title, description, url: '/', images: ['/og.png'] },
  twitter: { card: 'summary_large_image' }
}

const organization = { '@context': 'https://schema.org', '@type': 'Organization', name: 'Floknet', url: 'https://floknet.id', email: 'admin@floknet.id' }

export default async function Page() {
  const portal = await getPortal()
  return (
    <div className="min-h-screen px-4 py-6" style={{ ...themeVars(portal.profile.theme), background: 'var(--bg)', color: 'var(--bg-ink)' }}>
      <div className="mx-auto max-w-[480px]">
        <div className="flex justify-end"><ShareButton /></div>
        <main><PortalContent portal={portal} /></main>
      </div>
      <RecordView />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
    </div>
  )
}
