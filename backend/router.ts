import * as content from '@/backend/services/content'
import { query } from '@/backend/core/db'
import { fail, HttpError, json, session, type Session } from '@/backend/core/http'
import { upload } from '@/backend/services/media'
import { getPortal, recordView } from '@/backend/services/public'
import { exportStats, stats } from '@/backend/services/stats'
import * as users from '@/backend/services/users'

type Handler = (req: Request, s: Session, id: number) => Response | Promise<Response>
type Access = 'public' | 'editor' | 'super'
const routes: [string, Access, Handler][] = []
const add = (access: Access, pattern: string, handler: Handler) => routes.push([pattern, access, handler])

add('public', 'GET health', async () => {
  try {
    await query('SELECT 1')
    return json({ status: 'ok', db: 'ok' })
  } catch {
    return json({ status: 'error', db: 'tidak terhubung' }, 503)
  }
})
add('public', 'GET public/portal', async () => json(await getPortal()))
add('public', 'POST public/views', (req) => recordView(req))
add('public', 'POST auth/login', (req) => users.login(req))

// Super Admin dan Editor
add('editor', 'GET admin/me', (_, s) => users.me(s))
add('editor', 'PUT admin/password', (req, s) => users.changePassword(req, s))
add('editor', 'GET admin/stats', (req) => stats(req))
add('editor', 'GET admin/stats/export', (req) => exportStats(req))
add('editor', 'POST admin/media', (req, s) => upload(req, s))

// Konten: nama di URL, nama tabel, siapa yang boleh, dan cara menyimpan.
for (const [name, table, access, save] of [
  ['links', 'links', 'editor', content.saveLink],
  ['link-groups', 'link_groups', 'editor', content.saveGroup],
  ['socials', 'socials', 'super', content.saveSocial]
] as const) {
  add(access, `GET admin/${name}`, () => content.list(table))
  add(access, `POST admin/${name}`, (req) => save(req, 0))
  add(access, `PUT admin/${name}/order`, (req) => content.order(table, req))
  add(access, `PUT admin/${name}/{id}`, (req, _, id) => save(req, id))
  add(access, `DELETE admin/${name}/{id}`, (_r, _s, id) => content.remove(table, id))
}

// Khusus Super Admin
add('super', 'GET admin/profile', () => content.getProfile())
add('super', 'PUT admin/profile', (req) => content.saveProfile(req))
add('super', 'GET admin/users', () => users.listUsers())
add('super', 'POST admin/users', (req) => users.saveUser(req, 0))
add('super', 'PUT admin/users/{id}', (req, _, id) => users.saveUser(req, id))
add('super', 'DELETE admin/users/{id}', (_, s, id) => users.deleteUser(s, id))

async function handle(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path
  const last = parts[parts.length - 1]
  const id = /^[1-9]\d{0,14}$/.test(last) ? Number(last) : 0
  const key = `${req.method} ${(id ? [...parts.slice(0, -1), '{id}'] : parts).join('/')}`
  try {
    const route = routes.find(([pattern]) => pattern === key)
    if (!route) return json({ error: 'Alamat tidak ditemukan.' }, 404)
    const [, access, handler] = route
    let s = { id: 0, role: 'editor' } as Session
    if (access !== 'public') s = await session(req)
    if (access === 'super' && s.role !== 'super_admin') fail(403, 'Hanya Super Admin yang dapat melakukan tindakan ini.')
    return await handler(req, s, id)
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status)
    console.error(key, e)
    return json({ error: 'Terjadi kesalahan pada server. Coba lagi.' }, 500)
  }
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE }
