'use client'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import Modal from '@/frontend/components/ui/Modal'
import { useAdmin } from '@/frontend/lib/admin'
import { api } from '@/frontend/lib/api'
import { useAction } from '@/frontend/lib/hooks'
import type { AdminInfo } from '@/shared/types'

type Draft = AdminInfo & { password: string }

export default function UsersPage() {
  const me = useAdmin()
  const [users, setUsers] = useState<AdminInfo[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const { error, run } = useAction()
  const form = useAction()

  const load = useCallback(async () => setUsers(await api<AdminInfo[]>('/admin/users')), [])
  useEffect(() => void run(load), [run, load])

  function edit(u?: AdminInfo) {
    form.setError('')
    setDraft(u ? { ...u, password: '' } : { id: 0, username: '', email: '', role: 'editor', password: '' })
  }
  const set = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch })

  async function save(e: FormEvent) {
    e.preventDefault()
    const d = draft!
    const ok = await form.run(async () => {
      await api(d.id ? `/admin/users/${d.id}` : '/admin/users', { method: d.id ? 'PUT' : 'POST', body: d })
      await load()
    })
    if (ok) setDraft(null)
  }

  const remove = (u: AdminInfo) => confirm(`Hapus akun "${u.username}"?`) && void run(async () => {
    await api(`/admin/users/${u.id}`, { method: 'DELETE' })
    await load()
  })

  return (
    <div className="space-y-4">
      {error && <p className="error-box" role="alert">{error}</p>}
      <button type="button" className="btn-primary" onClick={() => edit()}><Plus size={16} />Tambah pengguna</button>
      <ul className="space-y-2">
        {users.map((u) => (
          <li key={u.id} className="card flex items-center gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{u.username}</p>
              <p className="truncate text-xs text-ink-muted">{u.email} · {u.role === 'super_admin' ? 'Super Admin' : 'Editor'}</p>
            </div>
            <button type="button" className="btn-ghost btn-sm" aria-label={`Ubah ${u.username}`} onClick={() => edit(u)}><Pencil size={16} /></button>
            {u.id !== me.id && <button type="button" className="btn-ghost btn-sm !text-red-700" aria-label={`Hapus ${u.username}`} onClick={() => remove(u)}><Trash2 size={16} /></button>}
          </li>
        ))}
      </ul>
      {draft && (
        <Modal title={draft.id ? 'Ubah pengguna' : 'Tambah pengguna'} onClose={() => setDraft(null)}>
          <form className="space-y-3" onSubmit={save}>
            {form.error && <p className="error-box" role="alert">{form.error}</p>}
            <label className="block"><span className="field-label">Username</span><input value={draft.username} onChange={(e) => set({ username: e.target.value })} className="field" required minLength={3} autoComplete="off" /></label>
            <label className="block"><span className="field-label">Email</span><input value={draft.email} onChange={(e) => set({ email: e.target.value })} type="email" className="field" required autoComplete="off" /></label>
            <label className="block"><span className="field-label">Peran</span>
              <select value={draft.role} onChange={(e) => set({ role: e.target.value as Draft['role'] })} className="field">
                <option value="editor">Editor (tautan dan statistik)</option>
                <option value="super_admin">Super Admin (semua)</option>
              </select>
            </label>
            <label className="block"><span className="field-label">{draft.id ? 'Password baru (kosongkan bila tetap)' : 'Password'}</span>
              <input value={draft.password} onChange={(e) => set({ password: e.target.value })} type="password" className="field" required={!draft.id} minLength={8} maxLength={72} autoComplete="new-password" />
            </label>
            <button className="btn-primary w-full" disabled={form.busy}>Simpan</button>
          </form>
        </Modal>
      )}
    </div>
  )
}
