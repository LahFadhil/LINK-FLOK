'use client'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { GripVertical, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import ImageField from '@/frontend/components/admin/ImageField'
import Modal from '@/frontend/components/ui/Modal'
import { api } from '@/frontend/lib/api'
import { moved, useAction, useSortable } from '@/frontend/lib/hooks'
import { ICON_OPTIONS } from '@/frontend/lib/icons'
import { fromLocalInput, toLocalInput } from '@/frontend/lib/portal'
import type { Link, LinkGroup } from '@/shared/types'

type Draft = Omit<Link, 'starts_at' | 'ends_at'> & { starts: string; ends: string }
const iso = (ms: number | null) => (ms ? new Date(ms).toISOString() : null)

function status(l: Link) {
  const now = Date.now()
  if (!l.is_published) return { label: 'Nonaktif', cls: 'bg-surface-muted text-ink-soft' }
  if (l.starts_at && l.starts_at > now) return { label: 'Terjadwal', cls: 'bg-amber-100 text-amber-900' }
  if (l.ends_at && l.ends_at <= now) return { label: 'Berakhir', cls: 'bg-red-100 text-red-800' }
  return { label: 'Tayang', cls: 'bg-green-100 text-green-800' }
}

function SectionList({ links, onSort, busy, onToggle, onEdit, onRemove }: {
  links: Link[]; onSort: (from: number, to: number) => void; busy: boolean
  onToggle: (l: Link) => void; onEdit: (l: Link) => void; onRemove: (l: Link) => void
}) {
  const ref = useSortable<HTMLUListElement>(onSort)
  return (
    <ul ref={ref} className="space-y-2">
      {links.map((l) => (
        <li key={l.id} className="card flex flex-wrap items-center gap-2 p-2">
          <span data-handle className="cursor-grab touch-none p-2 text-ink-muted" title="Seret untuk mengurutkan"><GripVertical size={18} /></span>
          <div className="min-w-0 flex-1 basis-40">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              {l.is_featured && <Star size={14} className="shrink-0 fill-amber-400 text-amber-600" aria-label="Sorotan" />}
              <span className="truncate">{l.title}</span>
            </p>
            <p className="truncate text-xs text-ink-muted">{l.url}</p>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status(l).cls}`}>{status(l).label}</span>
          <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => onToggle(l)}>{l.is_published ? 'Nonaktifkan' : 'Aktifkan'}</button>
          <button type="button" className="btn-ghost btn-sm" aria-label={`Ubah ${l.title}`} onClick={() => onEdit(l)}><Pencil size={16} /></button>
          <button type="button" className="btn-ghost btn-sm !text-red-700" aria-label={`Hapus ${l.title}`} onClick={() => onRemove(l)}><Trash2 size={16} /></button>
        </li>
      ))}
    </ul>
  )
}

export default function LinksPage() {
  const [links, setLinks] = useState<Link[]>([])
  const [groups, setGroups] = useState<LinkGroup[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [newGroup, setNewGroup] = useState('')
  const { busy, error, run } = useAction()
  const form = useAction()

  const load = useCallback(async () => {
    const [l, g] = await Promise.all([api<Link[]>('/admin/links'), api<LinkGroup[]>('/admin/link-groups')])
    setLinks(l)
    setGroups(g)
  }, [])
  useEffect(() => void run(load), [run, load])

  // Menjalankan perubahan lalu memuat ulang daftar, juga bila gagal.
  const change = (path: string, method: string, body?: unknown) =>
    run(async () => {
      try {
        await api(path, { method, body })
      } finally {
        await load()
      }
    })

  const sections = [
    ...groups.map((g) => ({ id: g.id, name: g.name, links: links.filter((l) => l.group_id === g.id) })),
    { id: 0, name: 'Tanpa kelompok', links: links.filter((l) => !l.group_id) }
  ]

  function reorder(sectionId: number, from: number, to: number) {
    const ids = sections.flatMap((s) => (s.id === sectionId ? moved(s.links, from, to) : s.links).map((l) => l.id))
    void change('/admin/links/order', 'PUT', { ids })
  }
  const groupsRef = useSortable<HTMLUListElement>((from, to) => void change('/admin/link-groups/order', 'PUT', { ids: moved(groups, from, to).map((g) => g.id) }))

  function edit(l?: Link) {
    form.setError('')
    setDraft(l
      ? { ...l, starts: toLocalInput(l.starts_at), ends: toLocalInput(l.ends_at) }
      : { id: 0, group_id: groups[0]?.id ?? null, slug: '', title: '', subtitle: '', url: 'https://', icon: 'link', image: '', is_featured: false, is_published: true, starts: '', ends: '' })
  }
  const set = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch })

  async function save(e: FormEvent) {
    e.preventDefault()
    const { id, starts, ends, ...rest } = draft!
    const body = { ...rest, starts_at: fromLocalInput(starts), ends_at: fromLocalInput(ends) }
    const ok = await form.run(async () => {
      await api(id ? `/admin/links/${id}` : '/admin/links', { method: id ? 'PUT' : 'POST', body })
      await load()
    })
    if (ok) setDraft(null)
  }

  const toggle = (l: Link) => void change(`/admin/links/${l.id}`, 'PUT', { ...l, is_published: !l.is_published, starts_at: iso(l.starts_at), ends_at: iso(l.ends_at) })
  const removeLink = (l: Link) => confirm(`Hapus tautan "${l.title}"?`) && void change(`/admin/links/${l.id}`, 'DELETE')

  async function addGroup(e: FormEvent) {
    e.preventDefault()
    if (await change('/admin/link-groups', 'POST', { name: newGroup })) setNewGroup('')
  }
  function renameGroup(g: LinkGroup) {
    const name = prompt('Nama kelompok', g.name)
    if (name && name !== g.name) void change(`/admin/link-groups/${g.id}`, 'PUT', { name })
  }
  const removeGroup = (g: LinkGroup) => confirm(`Hapus kelompok "${g.name}"? Tautannya tidak ikut terhapus.`) && void change(`/admin/link-groups/${g.id}`, 'DELETE')

  return (
    <div className="space-y-6">
      {error && <p className="error-box" role="alert">{error}</p>}
      <button type="button" className="btn-primary" onClick={() => edit()}><Plus size={16} />Tambah tautan</button>

      {sections.filter((s) => s.id || s.links.length).map((s) => (
        <section key={s.id}>
          <h2 className="mb-2 text-sm font-bold">{s.name}</h2>
          {!s.links.length && <p className="text-sm text-ink-muted">Belum ada tautan.</p>}
          <SectionList links={s.links} busy={busy} onSort={(a, b) => reorder(s.id, a, b)} onToggle={toggle} onEdit={edit} onRemove={removeLink} />
        </section>
      ))}

      <section className="card p-4">
        <h2 className="mb-3 font-bold">Kelompok tautan</h2>
        <ul ref={groupsRef} className="space-y-1">
          {groups.map((g) => (
            <li key={g.id} className="flex items-center gap-2">
              <span data-handle className="cursor-grab touch-none p-2 text-ink-muted" title="Seret untuk mengurutkan"><GripVertical size={16} /></span>
              <span className="flex-1 text-sm">{g.name}</span>
              <button type="button" className="btn-ghost btn-sm" aria-label={`Ubah nama ${g.name}`} onClick={() => renameGroup(g)}><Pencil size={15} /></button>
              <button type="button" className="btn-ghost btn-sm !text-red-700" aria-label={`Hapus ${g.name}`} onClick={() => removeGroup(g)}><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
        <form className="mt-3 flex gap-2" onSubmit={addGroup}>
          <input value={newGroup} onChange={(e) => setNewGroup(e.target.value)} className="field" required maxLength={60} placeholder="Nama kelompok baru" aria-label="Nama kelompok baru" />
          <button className="btn-outline" disabled={busy}>Tambah</button>
        </form>
      </section>

      {draft && (
        <Modal title={draft.id ? 'Ubah tautan' : 'Tambah tautan'} onClose={() => setDraft(null)}>
          <form className="space-y-3" onSubmit={save}>
            {form.error && <p className="error-box" role="alert">{form.error}</p>}
            <label className="block"><span className="field-label">Judul</span><input value={draft.title} onChange={(e) => set({ title: e.target.value })} className="field" required maxLength={60} placeholder="Maksimal sekitar 40 karakter" /></label>
            <label className="block"><span className="field-label">Keterangan (opsional)</span><input value={draft.subtitle} onChange={(e) => set({ subtitle: e.target.value })} className="field" maxLength={100} /></label>
            <label className="block"><span className="field-label">URL tujuan</span><input value={draft.url} onChange={(e) => set({ url: e.target.value })} className="field" required placeholder="https://, mailto:, atau tel:" /></label>
            <p className="text-xs text-ink-muted">Untuk WhatsApp pakai https://wa.me/628xxx; pesan pembuka dari Profil ditambahkan otomatis.</p>
            <label className="block"><span className="field-label">Slug (kosongkan untuk otomatis)</span><input value={draft.slug} onChange={(e) => set({ slug: e.target.value })} className="field" maxLength={60} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block"><span className="field-label">Kelompok</span>
                <select value={draft.group_id ?? ''} onChange={(e) => set({ group_id: Number(e.target.value) || null })} className="field">
                  <option value="">Tanpa kelompok</option>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </label>
              <label className="block"><span className="field-label">Ikon</span>
                <select value={draft.icon} onChange={(e) => set({ icon: e.target.value })} className="field">
                  {ICON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
              <label className="block"><span className="field-label">Tampil mulai</span><input value={draft.starts} onChange={(e) => set({ starts: e.target.value })} type="datetime-local" className="field" /></label>
              <label className="block"><span className="field-label">Sampai</span><input value={draft.ends} onChange={(e) => set({ ends: e.target.value })} type="datetime-local" className="field" /></label>
            </div>
            <ImageField label="Gambar kecil (opsional, menggantikan ikon)" value={draft.image} onChange={(image) => set({ image })} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={draft.is_published} onChange={(e) => set({ is_published: e.target.checked })} />Aktif</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={draft.is_featured} onChange={(e) => set({ is_featured: e.target.checked })} />Jadikan tautan sorotan</label>
            <button className="btn-primary w-full" disabled={form.busy}>Simpan</button>
          </form>
        </Modal>
      )}
    </div>
  )
}
