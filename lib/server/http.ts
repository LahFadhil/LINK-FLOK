import { createHmac } from 'node:crypto'
import { jwtVerify, SignJWT } from 'jose'
import { pool, query } from './db'

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const fail = (status: number, message: string): never => {
  throw new HttpError(status, message)
}

export const json = (data: unknown, status = 200) => Response.json(data, { status })

export function secret(): string {
  const s = process.env.JWT_SECRET || ''
  if (s.length >= 32) return s
  if (process.env.VERCEL) throw new Error('JWT_SECRET belum diisi')
  return s || 'floknet-link-dev-secret-change-me'
}

export async function body(req: Request): Promise<Record<string, any>> {
  const text = await req.text()
  if (text.length > 1 << 20) fail(413, 'Data terlalu besar.')
  try {
    const data = JSON.parse(text)
    if (data && typeof data === 'object') return data
  } catch {
    /* ditangani di bawah */
  }
  return fail(400, 'Format data tidak valid.')
}

/** Di Vercel header ini diisi oleh platform, bukan oleh pengunjung. */
export const clientIp = (req: Request) =>
  (req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'lokal').trim()

export const hmac = (value: string) => createHmac('sha256', secret()).update(value).digest('hex').slice(0, 32)

/** Batas percobaan per IP dalam jendela waktu. IP disimpan dalam bentuk teracak. */
export async function allow(req: Request, bucket: string, max: number, seconds: number): Promise<boolean> {
  const key = `${bucket}:${hmac(clientIp(req))}`
  if (Math.random() < 0.02) await pool.query(`DELETE FROM rate_limits WHERE at < now() - interval '1 day'`)
  const r = await pool.query(
    `INSERT INTO rate_limits (key)
     SELECT $1 WHERE (SELECT COUNT(*) FROM rate_limits WHERE key = $1 AND at > now() - make_interval(secs => $2)) < $3`,
    [key, seconds, max]
  )
  return r.rowCount === 1
}

export type Role = 'super_admin' | 'editor'
export interface Session {
  id: number
  role: Role
}

const key = () => new TextEncoder().encode(secret())

export const issueToken = (id: number) =>
  new SignJWT().setProtectedHeader({ alg: 'HS256' }).setSubject(String(id)).setIssuedAt().setExpirationTime('12h').sign(key())

/** Peran dibaca ulang dari database agar akun yang dihapus atau diturunkan langsung kehilangan akses. */
export async function session(req: Request): Promise<Session> {
  const header = req.headers.get('authorization') || ''
  if (!header.startsWith('Bearer ')) fail(401, 'Sesi tidak ditemukan. Silakan masuk kembali.')
  let id = 0
  try {
    id = Number((await jwtVerify(header.slice(7), key(), { algorithms: ['HS256'] })).payload.sub)
  } catch {
    fail(401, 'Sesi berakhir. Silakan masuk kembali.')
  }
  const [user] = await query<{ role: Role }>(`SELECT role FROM admin_users WHERE id = $1`, [id])
  if (!user) fail(401, 'Akun tidak ditemukan. Silakan masuk kembali.')
  return { id, role: user.role }
}
