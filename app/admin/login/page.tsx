'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { api, setSession } from '@/frontend/lib/api'
import { useAction } from '@/frontend/lib/hooks'
import type { AdminInfo } from '@/shared/types'

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run } = useAction()

  function submit(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      const r = await api<{ token: string; admin: AdminInfo }>('/auth/login', { method: 'POST', body: { username, password } })
      setSession(r.token, r.admin)
      // Hanya terima tujuan di dalam panel admin.
      const to = new URLSearchParams(location.search).get('redirect') || ''
      router.push(to === '/admin' || to.startsWith('/admin/') ? to : '/admin')
    })
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form className="card w-full max-w-sm space-y-4 p-6" onSubmit={submit}>
        <div className="text-center">
          <img src="/logo.png" alt="Logo Floknet" width={200} height={65} className="mx-auto" />
          <h1 className="mt-3 text-lg font-extrabold">Masuk admin</h1>
        </div>
        {error && <p className="error-box" role="alert">{error}</p>}
        <label className="block"><span className="field-label">Email atau username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} className="field" required autoComplete="username" autoCapitalize="off" />
        </label>
        <label className="block"><span className="field-label">Password</span>
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" className="field" required autoComplete="current-password" />
        </label>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
      </form>
    </main>
  )
}
