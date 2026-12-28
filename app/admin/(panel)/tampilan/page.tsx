'use client'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import PortalContent from '@/frontend/components/portal/PortalContent'
import { api } from '@/frontend/lib/api'
import { moved, useAction, useSortable } from '@/frontend/lib/hooks'
import { portalBlocks, themeVars } from '@/frontend/lib/portal'
import type { Link, LinkGroup, Portal, Profile, Social, Theme } from '@/shared/types'

const DEFAULTS: Required<Theme> = { accent: '#0EA5E9', title: '#0B3B8C', background: '#F8FAFC', button_shape: 'rounded', order: [] }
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

  const view = data && { ...data, profile: { ...data.profile, theme } }
  const blocks = view ? portalBlocks(view) : []

  function move(from: number, to: number) {
    const order = moved(blocks.map((b) => b.key), from, to)
    // Kelompok yang bertukar tempat juga diubah urutannya, sama seperti di menu Tautan.
    setData({ ...data!, groups: order.flatMap((key) => data!.groups.filter((g) => key === `group:${g.id}`)) })
    setTheme({ ...theme, order })
  }
  const listRef = useSortable<HTMLOListElement>(move)

  function save(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      if (data!.groups.length) await api('/admin/link-groups/order', { method: 'PUT', body: { ids: data!.groups.map((g) => g.id) } })
      await api('/admin/profile', { method: 'PUT', body: view!.profile })
    }, 'Tampilan disimpan.')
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
        {view && (
          <div>
            <span className="field-label">Urutan isi halaman</span>
            <p className="mb-2 text-xs text-ink-muted">Naikkan, turunkan, atau seret. Logo dan nama selalu di atas. Klik Simpan tampilan untuk menerapkan.</p>
            <ol ref={listRef} className="space-y-2">
              {blocks.map((b, i) => (
                <li key={b.key} className="flex items-center gap-2 rounded-btn border border-surface-line bg-white px-2 py-1.5">
                  <span data-handle className="cursor-grab touch-none p-1.5 text-ink-muted" title="Seret untuk mengurutkan"><GripVertical size={16} /></span>
                  <span className="min-w-0 flex-1 break-words text-sm font-semibold">
                    {b.label}
                    {b.empty && <span className="block text-xs font-normal text-ink-muted">Kosong, belum tampil di halaman</span>}
                  </span>
                  <button type="button" className="btn-outline btn-sm" aria-label={`Naikkan ${b.label}`} disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp size={15} /></button>
                  <button type="button" className="btn-outline btn-sm" aria-label={`Turunkan ${b.label}`} disabled={i === blocks.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={15} /></button>
                </li>
              ))}
            </ol>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={busy || !data}>Simpan tampilan</button>
          <button type="button" className="btn-outline" onClick={() => setTheme({ ...DEFAULTS, order: theme.order })}>Warna bawaan</button>
          <button type="button" className="btn-outline" onClick={() => setTheme({ ...theme, order: [] })}>Urutan bawaan</button>
        </div>
      </form>
      {view && (
        <div className="mx-auto h-[640px] w-[320px] overflow-hidden rounded-[36px] border-[10px] border-navy-950 shadow-lift" aria-label="Pratinjau di HP">
          <div className="h-full overflow-y-auto px-3 py-6" style={{ ...themeVars(theme), background: 'var(--bg)', color: 'var(--bg-ink)' }}>
            <PortalContent portal={view} preview />
          </div>
        </div>
      )}
    </div>
  )
}
