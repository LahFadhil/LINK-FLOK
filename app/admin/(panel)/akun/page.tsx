'use client'
import { useState, type FormEvent } from 'react'
import { useAdmin } from '@/frontend/lib/admin'
import { api } from '@/frontend/lib/api'
import { useAction } from '@/frontend/lib/hooks'

export default function AccountPage() {
  const me = useAdmin()
  const { busy, error, notice, run } = useAction()
  const [oldPassword, setOld] = useState('')
  const [newPassword, setNew] = useState('')

  async function save(e: FormEvent) {
    e.preventDefault()
    const ok = await run(() => api('/admin/password', { method: 'PUT', body: { old_password: oldPassword, new_password: newPassword } }), 'Password diganti.')
    if (ok) {
      setOld('')
      setNew('')
    }
  }

  return (
    <form className="card max-w-md space-y-4 p-4" onSubmit={save}>
      <p className="text-sm">{me.username} · {me.email}</p>
      {error && <p className="error-box" role="alert">{error}</p>}
      {notice && <p className="ok-box" role="status">{notice}</p>}
      <label className="block"><span className="field-label">Password lama</span><input value={oldPassword} onChange={(e) => setOld(e.target.value)} type="password" className="field" required autoComplete="current-password" /></label>
      <label className="block"><span className="field-label">Password baru</span><input value={newPassword} onChange={(e) => setNew(e.target.value)} type="password" className="field" required minLength={8} maxLength={72} autoComplete="new-password" /></label>
      <button className="btn-primary" disabled={busy}>Ganti password</button>
    </form>
  )
}
