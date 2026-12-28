'use client'
// Isi portal; dipakai halaman publik dan pratinjau di panel admin.
import { useState, type CSSProperties } from 'react'
import { Play } from 'lucide-react'
import { LUCIDE_ICONS } from '@/frontend/lib/icons'
import { PLATFORMS, portalBlocks, youtubeId } from '@/frontend/lib/portal'
import type { Portal, PublicLink } from '@/shared/types'
import SocialIcon from './SocialIcon'

// Saat disorot atau ditekan, tombol berubah ke warna aksen (sama dengan tombol sorotan).
const ACCENT_ON_TOUCH = 'hover:border-transparent hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] active:border-transparent active:bg-[var(--accent)] active:text-[var(--accent-ink)]'

function LinkButton({ link, featured, preview }: { link: PublicLink; featured?: boolean; preview?: boolean }) {
  const Icon = LUCIDE_ICONS[link.icon]
  const Tag = preview ? 'div' : 'a'
  const style: CSSProperties = featured
    ? { borderRadius: 'var(--radius)', background: 'var(--accent)', color: 'var(--accent-ink)' }
    : { borderRadius: 'var(--radius)' }
  return (
    // <a> biasa: /go/:slug ditangani server agar klik tercatat.
    <Tag href={preview ? undefined : `/go/${link.slug}`} rel="noopener" style={style}
      className={`muncul flex min-h-[56px] w-full items-center gap-3 border px-3 py-2 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.98] ${featured ? 'border-transparent' : `group border-surface-line bg-white text-ink ${ACCENT_ON_TOUCH}`}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full ${featured ? 'bg-white/25' : 'bg-surface-muted text-navy-800 group-hover:bg-white/25 group-hover:text-[var(--accent-ink)] group-active:bg-white/25 group-active:text-[var(--accent-ink)]'}`}>
        {link.image ? <img src={link.image} alt="" width={40} height={40} loading="lazy" className="h-full w-full object-cover" />
          : Icon ? <Icon size={20} aria-hidden /> : <SocialIcon name={link.icon} />}
      </span>
      <span className="min-w-0 flex-1 text-center">
        <span className="block break-words text-sm font-semibold">{link.title}</span>
        {link.subtitle && <span className={`block text-xs ${featured ? '' : 'text-ink-muted group-hover:text-[var(--accent-ink)] group-active:text-[var(--accent-ink)]'}`}>{link.subtitle}</span>}
      </span>
      <span className="w-10 shrink-0" aria-hidden />
    </Tag>
  )
}

function Video({ url, preview }: { url: string; preview?: boolean }) {
  // Pemutar baru dimuat setelah diketuk agar halaman tetap ringan.
  const [playing, setPlaying] = useState(false)
  const id = youtubeId(url)
  if (!id) return null
  return (
    <div className="mt-6 aspect-video overflow-hidden rounded-card bg-navy-950">
      {playing ? (
        <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title="Video Floknet"
          allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      ) : (
        <button type="button" className="relative block h-full w-full" aria-label="Putar video Floknet" disabled={preview} onClick={() => setPlaying(true)}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" width={480} height={360} loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-navy-950/80 text-white"><Play size={24} /></span>
        </button>
      )}
    </div>
  )
}

export default function PortalContent({ portal, preview }: { portal: Portal; preview?: boolean }) {
  const { profile, socials } = portal
  const blocks = portalBlocks(portal).filter((b) => !b.empty)
  const Name = preview ? 'p' : 'h1'
  const SocialTag = preview ? 'span' : 'a'

  return (
    <>
      <header className="text-center">
        {profile.logo && <img src={profile.logo} alt={`Logo ${profile.name}`} fetchPriority="high" className="mx-auto h-32 w-full object-contain" />}
        <Name className="mt-3 text-xl font-extrabold" style={{ color: 'var(--title)' }}>{profile.name}</Name>
        {profile.bio && <p className="mt-1 text-sm">{profile.bio}</p>}
      </header>

      {blocks.map((b, i) => {
        if (b.key === 'socials') return (
          <ul key={b.key} className={`${i ? 'mt-6' : 'mt-4'} flex flex-wrap justify-center gap-3`} aria-label="Media sosial">
            {socials.map((s) => (
              <li key={s.id}>
                <SocialTag href={preview ? undefined : s.url} target="_blank" rel="noopener"
                  aria-label={preview ? undefined : `${PLATFORMS[s.platform] || s.platform} Floknet`}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border border-surface-line bg-white text-navy-800 shadow-card transition hover:-translate-y-0.5 ${ACCENT_ON_TOUCH}`}>
                  <SocialIcon name={s.platform} />
                </SocialTag>
              </li>
            ))}
          </ul>
        )
        if (b.key === 'video') return <Video key={b.key} url={profile.video_url} preview={preview} />
        if (b.key === 'featured') return (
          <div key={b.key} className="mt-6 space-y-3">{b.links.map((l) => <LinkButton key={l.id} link={l} featured preview={preview} />)}</div>
        )
        return (
          <section key={b.key} className="mt-6">
            <h2 className="mb-2 text-center text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--bg-ink)' }}>{b.label}</h2>
            <div className="space-y-3">{b.links.map((l) => <LinkButton key={l.id} link={l} preview={preview} />)}</div>
          </section>
        )
      })}

      <footer className="mt-10 space-y-1 text-center text-xs">
        <p>{preview ? <span className="inline-block px-2 py-1.5 font-semibold underline">floknet.id</span>
          : <a href="https://floknet.id" className="inline-block px-2 py-1.5 font-semibold underline">floknet.id</a>}</p>
        <p suppressHydrationWarning>© {new Date().getFullYear()} {profile.name}</p>
        <p>Kami mencatat kunjungan dan klik secara anonim untuk statistik. Alamat IP tidak disimpan.</p>
      </footer>
    </>
  )
}
