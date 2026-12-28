const BASE = '/api/v1'
const TOKEN_KEY = 'fl_token'
const ADMIN_KEY = 'fl_admin'

/** Error dari API (atau kegagalan koneksi dengan status 0). */
export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getToken(): string {
  return sessionStorage.getItem(TOKEN_KEY) || ''
}

export function setToken(token: string) {
  if (token) sessionStorage.setItem(TOKEN_KEY, token)
  else sessionStorage.removeItem(TOKEN_KEY)
}

export function getStoredAdmin<T>(): T | null {
  try {
    const raw = sessionStorage.getItem(ADMIN_KEY)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function setStoredAdmin(admin: unknown) {
  if (admin) sessionStorage.setItem(ADMIN_KEY, JSON.stringify(admin))
  else sessionStorage.removeItem(ADMIN_KEY)
}

function handleAuthExpired() {
  setToken('')
  sessionStorage.removeItem(ADMIN_KEY)
  window.dispatchEvent(new Event('fl-auth-expired'))
  if (location.pathname.startsWith('/admin') && !location.pathname.startsWith('/admin/login')) {
    location.assign('/admin/login?redirect=' + encodeURIComponent(location.pathname + location.search))
  }
}

interface ApiOptions extends Omit<RequestInit, 'body'> {
  /** Objek dikirim sebagai JSON; FormData dikirim apa adanya (unggah file). */
  body?: unknown
}

async function request(path: string, options: ApiOptions = {}): Promise<Response> {
  const { body, headers: extraHeaders, ...rest } = options
  const headers = new Headers(extraHeaders)
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
    payload = JSON.stringify(body)
  }
  try {
    return await fetch(BASE + path, { ...rest, headers, body: payload })
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', 0)
  }
}

async function failed(res: Response, path: string): Promise<never> {
  let msg = `Permintaan gagal (${res.status}).`
  try {
    const data = (await res.json()) as { error?: string }
    if (data?.error) msg = data.error
  } catch {
    /* respons bukan JSON */
  }
  if (res.status === 401 && !path.startsWith('/auth/')) handleAuthExpired()
  throw new ApiError(msg, res.status)
}

/** Panggil endpoint `/api/v1` dengan JSON + token admin otomatis. */
export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const res = await request(path, options)
  if (!res.ok) return failed(res, path)
  const text = await res.text()
  if (!text) return null as T
  try {
    return JSON.parse(text) as T
  } catch {
    throw new ApiError('Respons server tidak valid.', res.status)
  }
}

/** Unduh file (mis. ekspor CSV) dengan token admin. */
export async function download(path: string, filename: string) {
  const res = await request(path)
  if (!res.ok) return failed(res, path)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function errorMessage(e: unknown, fallback = 'Terjadi kesalahan. Coba lagi.'): string {
  if (e instanceof Error && e.message) return e.message
  return fallback
}
