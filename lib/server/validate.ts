/** Hanya menerima https, mailto, dan tel. */
export function validURL(raw: string): boolean {
  if (raw.length > 2000 || /\s/.test(raw)) return false
  if (/^(mailto|tel):./.test(raw)) return true
  if (!raw.startsWith('https://')) return false
  try {
    const u = new URL(raw)
    return !!u.hostname && !u.username && !u.password
  } catch {
    return false
  }
}

/** Path lokal (hasil unggah atau aset publik), bukan alamat luar. */
export const validImage = (p: string) => p === '' || (p.startsWith('/') && !p.startsWith('//') && !/[\\ "']/.test(p))

export const validYoutube = (u: string) =>
  /^https:\/\/(www\.|m\.)?(youtube\.com\/(watch\?v=|shorts\/|embed\/)|youtu\.be\/)[A-Za-z0-9_-]{11}([?&#].*)?$/.test(u)

export const validColor = (c: string) => /^#[0-9A-Fa-f]{6}$/.test(c)

export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '')

/** Menambahkan pesan pembuka ke tautan wa.me yang belum punya parameter text. */
export function withWAMessage(raw: string, message: string): string {
  if (!message || !raw.startsWith('https://wa.me/')) return raw
  const u = new URL(raw)
  if (u.searchParams.get('text')) return raw
  u.searchParams.set('text', message)
  return u.toString().replace(/\+/g, '%20')
}

/** 08xx / +62 8xx menjadi 628xx. */
export const normalizePhone = (s: string) => s.replace(/\D/g, '').replace(/^0/, '62')

/** Hanya nama host dari referrer yang disimpan. */
export function hostOf(ref: string): string {
  try {
    return new URL(ref).hostname.replace(/^www\./, '').slice(0, 100)
  } catch {
    return ''
  }
}

export function deviceOf(userAgent: string): string {
  const ua = userAgent.toLowerCase()
  if (/ipad|tablet/.test(ua)) return 'tablet'
  return /mobi|android/.test(ua) ? 'hp' : 'desktop'
}

/** Mencegah isi sel CSV dijalankan sebagai rumus, lalu mengutipnya. */
export const csvCell = (v: unknown) => {
  let s = String(v ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
