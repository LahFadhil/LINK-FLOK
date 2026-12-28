const TOKEN_KEY = 'fl_token'
const ADMIN_KEY = 'fl_admin'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export const getToken = () => sessionStorage.getItem(TOKEN_KEY) || ''

export function getAdmin<T>(): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(ADMIN_KEY) || 'null') as T | null
  } catch {
    return null
  }
}

export function setSession(token: string, admin: unknown) {
  sessionStorage.setItem(TOKEN_KEY, token)
  sessionStorage.setItem(ADMIN_KEY, JSON.stringify(admin))
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(ADMIN_KEY)
}

interface ApiOptions {
  method?: string
  /** Objek dikirim sebagai JSON; FormData dikirim apa adanya (unggah file). */
  body?: unknown
}

async function request(path: string, { method, body }: ApiOptions = {}): Promise<Response> {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  let res: Response
  try {
    res = await fetch('/api/v1' + path, { method, headers, body: isForm ? body : body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', 0)
  }
  if (res.ok) return res
  const data = await res.json().catch(() => null)
  if (res.status === 401 && !path.startsWith('/auth/')) {
    clearSession()
    location.assign('/admin/login?redirect=' + encodeURIComponent(location.pathname))
  }
  throw new ApiError(data?.error || `Permintaan gagal (${res.status}).`, res.status)
}

export const api = async <T = unknown>(path: string, options?: ApiOptions): Promise<T> => (await request(path, options)).json()

export async function download(path: string, filename: string) {
  const url = URL.createObjectURL(await (await request(path)).blob())
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
