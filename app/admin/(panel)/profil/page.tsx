'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { GripVertical, Plus, Trash2 } from 'lucide-react'
import ImageField from '@/frontend/components/admin/ImageField'
import { api } from '@/frontend/lib/api'
import { moved, useAction, useSortable } from '@/frontend/lib/hooks'
import { PLATFORMS } from '@/frontend/lib/portal'
import type { Profile, Social } from '@/shared/types'

type Row = Social & { key: number }

export default function ProfilePage() {
  const [draft, setDraft] = useState<Profile | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const nextKey = useRef(0)
  const { busy, error, notice, run } = useAction()

  useEffect(() => {
    void run(async () => {
      const [profile, socials] = await Promise.all([api<Profile>('/admin/profile'), api<Social[]>('/admin/socials')])
      setDraft(profile)
      setRows(socials.map((s) => ({ ...s, key: ++nextKey.current })))
    })
  }, [run])

  const set = (patch: Partial<Profile>) => setDraft((d) => d && { ...d, ...patch })
  // Hanya baris yang bersangkutan yang diubah agar isian lain tidak hilang.
  const setRow = (key: number, patch: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  function save(e: FormEvent) {
    e.preventDefault()
    void run(async () => setDraft(await api<Profile>('/admin/profile', { method: 'PUT', body: draft })), 'Profil disimpan.')
  }

  const saveSocial = (row: Row) => void run(async () => {
    const saved = await api<Social>(row.id ? `/admin/socials/${row.id}` : '/admin/socials', { method: row.id ? 'PUT' : 'POST', body: row })
    setRow(row.key, saved)
  }, 'Ikon disimpan.')

  function removeSocial(row: Row) {
    if (row.id && !confirm(`Hapus ikon ${PLATFORMS[row.platform]}?`)) return
    void run(async () => {
      if (row.id) await api(`/admin/socials/${row.id}`, { method: 'DELETE' })
      setRows((all) => all.filter((r) => r.key !== row.key))
    })
  }

  const listRef = useSortable<HTMLUListElement>((from, to) => {
    const next = moved(rows, from, to)
    setRows(next)
    void run(() => api('/admin/socials/order', { method: 'PUT', body: { ids: next.filter((r) => r.id).map((r) => r.id) } }))
  })

  return (
    <div className="space-y-6">
      {error && <p className="error-box" role="alert">{error}</p>}
      {notice && <p className="ok-box" role="status">{notice}</p>}
      {draft && (
        <>
          <form className="card space-y-4 p-4" onSubmit={save}>
            <ImageField label="Logo" value={draft.logo} onChange={(logo) => set({ logo })} />
            <label className="block"><span className="field-label">Nama</span><input value={draft.name} onChange={(e) => set({ name: e.target.value })} className="field" required maxLength={60} /></label>
            <label className="block"><span className="field-label">Bio satu kalimat</span><input value={draft.bio} onChange={(e) => set({ bio: e.target.value })} className="field" maxLength={160} /></label>
            <label className="block"><span className="field-label">Nomor WhatsApp</span><input value={draft.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} className="field" inputMode="tel" placeholder="62812..." /></label>
            <label className="block"><span className="field-label">Pesan pembuka WhatsApp</span><textarea value={draft.wa_message} onChange={(e) => set({ wa_message: e.target.value })} className="field" rows={2} maxLength={300} /></label>
            <label className="block"><span className="field-label">Video YouTube pilihan (opsional)</span><input value={draft.video_url} onChange={(e) => set({ video_url: e.target.value })} className="field" placeholder="https://youtu.be/..." /></label>
            <button className="btn-primary" disabled={busy}>Simpan profil</button>
          </form>

          <section className="card p-4">
            <h2 className="font-bold">Ikon media sosial</h2>
            <p className="mb-3 text-xs text-ink-muted">Isi URL resmi, centang Aktif, lalu Simpan. Ikon yang tidak aktif tidak tampil.</p>
            <ul ref={listRef} className="space-y-3">
              {rows.map((s) => (
                <li key={s.key} className="flex flex-wrap items-center gap-2 border-b border-surface-line pb-3">
                  <span data-handle className="cursor-grab touch-none p-2 text-ink-muted" title="Seret untuk mengurutkan"><GripVertical size={16} /></span>
                  <select value={s.platform} onChange={(e) => setRow(s.key, { platform: e.target.value })} className="field !w-36" aria-label="Platform">
                    {Object.entries(PLATFORMS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                  <input value={s.url} onChange={(e) => setRow(s.key, { url: e.target.value })} className="field min-w-0 flex-1 basis-48" aria-label={`URL ${PLATFORMS[s.platform]}`} />
                  <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" className="h-4 w-4" checked={!!s.is_published} onChange={(e) => setRow(s.key, { is_published: e.target.checked })} />Aktif</label>
                  <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => saveSocial(s)}>Simpan</button>
                  <button type="button" className="btn-ghost btn-sm !text-red-700" aria-label="Hapus ikon" onClick={() => removeSocial(s)}><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
            <button type="button" className="btn-outline btn-sm mt-3" onClick={() => setRows((all) => [...all, { id: 0, key: ++nextKey.current, platform: 'instagram', url: 'https://', is_published: true }])}><Plus size={15} />Tambah ikon</button>
          </section>
        </>
      )}
    </div>
  )
}
