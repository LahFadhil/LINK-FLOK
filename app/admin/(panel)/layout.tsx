'use client'
import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { BarChart3, ExternalLink, KeyRound, Link as LinkIcon, LogOut, Palette, UserCircle, UserCog } from 'lucide-react'
import { clearSession, getAdmin, getToken } from '@/frontend/lib/api'
import { AdminContext } from '@/frontend/lib/admin'
import type { AdminInfo } from '@/shared/types'

const MENU = [
  { href: '/admin', label: 'Tautan', title: 'Tautan', icon: LinkIcon },
  { href: '/admin/statistik', label: 'Statistik', title: 'Statistik', icon: BarChart3 },
  { href: '/admin/profil', label: 'Profil', title: 'Profil', icon: UserCircle, superAdmin: true },
  { href: '/admin/tampilan', label: 'Tampilan', title: 'Tampilan', icon: Palette, superAdmin: true },
  { href: '/admin/pengguna', label: 'Pengguna', title: 'Pengguna', icon: UserCog, superAdmin: true },
  { href: '/admin/akun', label: 'Akun', title: 'Akun saya', icon: KeyRound }
]

export default function PanelLayout({ children }: { children: ReactNode }) {
  const router = useRouter()
  const path = usePathname()
  const [admin, setAdmin] = useState<AdminInfo | null>(null)
  const current = MENU.find((m) => m.href === path)
  const isSuper = admin?.role === 'super_admin'
  const forbidden = !!admin && !!current?.superAdmin && !isSuper

  // Sesi disimpan di browser; hak akses tetap diperiksa ulang oleh API.
  useEffect(() => {
    const a = getToken() ? getAdmin<AdminInfo>() : null
    if (!a) router.replace('/admin/login?redirect=' + encodeURIComponent(path))
    else setAdmin(a)
  }, [path, router])
  useEffect(() => {
    if (forbidden) router.replace('/admin')
  }, [forbidden, router])

  if (!admin || forbidden) return null

  function logout() {
    clearSession()
    router.push('/admin/login')
  }

  return (
    <AdminContext.Provider value={admin}>
      <div className="min-h-screen">
        <header className="sticky top-0 z-20 border-b border-surface-line bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2">
            <p className="font-extrabold text-navy-900">Link Floknet <span className="text-xs font-semibold text-ink-muted">{isSuper ? 'Super Admin' : 'Editor'}</span></p>
            <div className="flex gap-2">
              <a href="/" target="_blank" className="btn-ghost btn-sm" aria-label="Lihat portal"><ExternalLink size={15} /><span className="hidden sm:inline">Lihat portal</span></a>
              <button type="button" className="btn-outline btn-sm" onClick={logout}><LogOut size={15} />Keluar</button>
            </div>
          </div>
          <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2" aria-label="Menu admin">
            {MENU.filter((m) => isSuper || !m.superAdmin).map((m) => (
              <Link key={m.href} href={m.href}
                className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold ${path === m.href ? 'border-brand-700 text-brand-700' : 'border-transparent text-ink-muted'}`}>
                <m.icon size={16} />{m.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto max-w-5xl p-4 md:py-8">
          <h1 className="mb-4 text-xl font-extrabold">{current?.title}</h1>
          {children}
        </main>
      </div>
    </AdminContext.Provider>
  )
}
