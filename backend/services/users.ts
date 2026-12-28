import bcrypt from 'bcryptjs'
import { remove, save } from './content'
import { pool, query } from '../core/db'
import { allow, body, fail, issueToken, json, type Session } from '../core/http'

const COLS = 'id, username, email, role, created_at, updated_at'
// bcrypt hanya membaca 72 byte pertama.
const validPassword = (p: string) => p.length >= 8 && Buffer.byteLength(p) <= 72
const RULE = 'Password minimal 8 karakter (maksimal 72).'

/** Menerima username atau email. */
export async function login(req: Request) {
  if (!(await allow(req, 'login', 10, 900))) fail(429, 'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.')
  const b = await body(req)
  const [u] = await query(
    `SELECT id, username, email, password_hash, role FROM admin_users WHERE lower(username) = lower($1) OR lower(email) = lower($1)`,
    [String(b.username || '').trim()])
  if (!u || !(await bcrypt.compare(String(b.password || ''), u.password_hash))) fail(401, 'Email atau password salah.')
  const { password_hash: _, ...admin } = u
  return json({ token: await issueToken(u.id), admin })
}

export const me = (s: Session) => save(`SELECT ${COLS} FROM admin_users WHERE id = $1`, [s.id], '')

export async function changePassword(req: Request, s: Session) {
  const b = await body(req)
  const [u] = await query(`SELECT password_hash FROM admin_users WHERE id = $1`, [s.id])
  if (!(await bcrypt.compare(String(b.old_password || ''), u.password_hash))) fail(400, 'Password lama salah.')
  const next = String(b.new_password || '')
  if (!validPassword(next)) fail(400, RULE)
  await pool.query(`UPDATE admin_users SET password_hash = $1, updated_at = now() WHERE id = $2`, [await bcrypt.hash(next, 10), s.id])
  return json({ ok: true })
}

export const listUsers = async () => json(await query(`SELECT ${COLS} FROM admin_users ORDER BY id`))

export async function saveUser(req: Request, id: number) {
  const b = await body(req)
  const username = String(b.username || '').trim()
  const email = String(b.email || '').trim().toLowerCase()
  const password = String(b.password || '')
  const role = String(b.role || '')
  if (username.length < 3 || /[\s@]/.test(username)) fail(400, 'Username minimal 3 karakter, tanpa spasi dan tanpa @.')
  if (!/^[^\s@<>]+@[^\s@<>]+$/.test(email)) fail(400, 'Email tidak valid.')
  if (role !== 'super_admin' && role !== 'editor') fail(400, 'Peran tidak valid.')
  if ((!id || password) && !validPassword(password)) fail(400, RULE)
  if (id && role !== 'super_admin') {
    // Harus selalu ada minimal satu Super Admin.
    const [r] = await query(
      `SELECT EXISTS (SELECT 1 FROM admin_users WHERE id = $1 AND role = 'super_admin')
          AND (SELECT COUNT(*) FROM admin_users WHERE role = 'super_admin') = 1 AS last`, [id])
    if (r.last) fail(400, 'Harus ada minimal satu Super Admin.')
  }
  const args: unknown[] = [username, email, role, password ? await bcrypt.hash(password, 10) : '']
  const conflict = 'Username atau email sudah dipakai.'
  return id
    ? save(`UPDATE admin_users SET username = $1, email = $2, role = $3, password_hash = COALESCE(NULLIF($4, ''), password_hash), updated_at = now()
            WHERE id = $5 RETURNING ${COLS}`, [...args, id], conflict)
    : save(`INSERT INTO admin_users (username, email, role, password_hash) VALUES ($1, $2, $3, $4) RETURNING ${COLS}`, args, conflict)
}

export function deleteUser(s: Session, id: number) {
  if (id === s.id) fail(400, 'Akun sendiri tidak bisa dihapus.')
  return remove('admin_users', id)
}
