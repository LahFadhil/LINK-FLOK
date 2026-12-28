import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-5xl font-extrabold text-brand-700">404</p>
      <h1 className="text-xl font-bold">Halaman tidak ditemukan</h1>
      <p className="text-sm text-ink-muted">Alamat yang Anda buka tidak tersedia.</p>
      <Link href="/" className="btn-primary">Kembali ke halaman utama</Link>
    </main>
  )
}
