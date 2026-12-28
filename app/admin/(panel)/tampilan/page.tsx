'use client'
import { useEffect, useState, type FormEvent } from 'react'
import PortalContent from '@/components/PortalContent'
import { api } from '@/lib/client/api'
import { useAction } from '@/lib/client/hooks'
import { themeVars } from '@/lib/portal'
import type { Link, LinkGroup, Portal, Profile, Social, Theme } from '@/lib/types'

const DEFAULTS: Required<Theme> = { accent: '#0EA5E9', title: '#0B3B8C', background: '#F8FAFC', button_shape: 'rounded' }
const COLORS = [['accent', 'Warna aksen dan tombol sorotan'], ['title', 'Warna judul'], ['background', 'Warna latar']] as const

export default function AppearancePage() {
  const [data, setData] = useState<Portal | null>(null)
  const [theme, setTheme] = useState(DEFAULTS)
  const { busy, error, notice, run } = useAction()

  useEffect(() => {
    void run(async () => {
      const [profile, socials, groups, links] = await Promise.all([
        api<Profile>('/admin/profile'), api<Social[]>('/admin/socials'), api<LinkGroup[]>('/admin/link-groups'), api<Link[]>('/admin/links')
      ])
      const now = Date.now()
      setTheme({ ...DEFAULTS, ...profile.theme })
      setData({
        profile,
        socials: socials.filter((s) => s.is_published),
        groups,
        links: links.filter((l) => l.is_published && (!l.starts_at || l.starts_at <= now) && (!l.ends_at || l.ends_at > now))
      })
    })
  }, [run])

  function save(e: FormEvent) {
    e.preventDefault()
    void run(() => api('/admin/profile', { method: 'PUT', body: { ...data!.profile, theme } }), 'Tampilan disimpan.')
  }

  return (
    <div className="grid items-start gap-6 md:grid-cols-[1fr_340px]">
      <form className="card space-y-4 p-4" onSubmit={save}>
        {error && <p className="error-box" role="alert">{error}</p>}
        {notice && <p className="ok-box" role="status">{notice}</p>}
        {COLORS.map(([key, label]) => (
          <label key={key} className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">{label}</span>
            <input type="color" value={theme[key]} onChange={(e) => setTheme({ ...theme, [key]: e.target.value })} className="h-10 w-16 cursor-pointer rounded border border-surface-line" />
          </label>
        ))}
        <label className="block"><span className="field-label">Bentuk tombol</span>
          <select value={theme.button_shape} onChange={(e) => setTheme({ ...theme, button_shape: e.target.value as Required<Theme>['button_shape'] })} className="field">
            <option value="rounded">Sudut membulat</option>
            <option value="pill">Kapsul</option>
            <option value="square">Kotak</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button className="btn-primary" disabled={busy || !data}>Simpan tampilan</button>
          <button type="button" className="btn-outline" onClick={() => setTheme(DEFAULTS)}>Warna bawaan</button>
        </div>
      </form>
      {data && (
        <div className="mx-auto h-[640px] w-[320px] overflow-hidden rounded-[36px] border-[10px] border-navy-950 shadow-lift" aria-label="Pratinjau di HP">
          <div className="h-full overflow-y-auto px-3 py-6" style={{ ...themeVars(theme), background: 'var(--bg)', color: 'var(--bg-ink)' }}>
            <PortalContent portal={data} preview />
          </div>
        </div>
      )}
    </div>
  )
}
