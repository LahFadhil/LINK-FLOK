import { pool, query } from '../core/db'
import { body, fail, json } from '../core/http'
import { normalizePhone, slugify, validColor, validImage, validURL, validYoutube } from '../core/validate'

const PLATFORMS = ['instagram', 'youtube', 'pinterest', 'tiktok', 'facebook', 'linkedin', 'whatsapp', 'website']
type Table = 'links' | 'link_groups' | 'socials'

const text = (v: unknown) => String(v ?? '').trim()

/** Menjalankan INSERT/UPDATE ... RETURNING dan menerjemahkan error database. */
export async function save(sql: string, args: unknown[], conflict: string) {
  try {
    const [row] = await query(sql, args)
    if (!row) fail(404, 'Data tidak ditemukan.')
    return json(row)
  } catch (e) {
    const code = (e as { code?: string }).code
    if (code === '23505') fail(409, conflict)
    if (code === '23503') fail(400, 'Kelompok tidak ditemukan.')
    throw e
  }
}

export const list = async (table: Table) => json(await query(`SELECT * FROM ${table} ORDER BY sort_order, id`))

// Nama tabel hanya berasal dari tabel rute, bukan dari pengguna.
export async function remove(table: Table | 'admin_users', id: number) {
  const r = await pool.query(`DELETE FROM ${table} WHERE id = $1`, [id])
  if (!r.rowCount) fail(404, 'Data tidak ditemukan.')
  return json({ ok: true })
}

/** Menyimpan urutan sesuai posisi id dalam daftar. */
export async function order(table: Table, req: Request) {
  const { ids } = await body(req)
  if (!Array.isArray(ids) || !ids.every(Number.isInteger)) fail(400, 'Daftar urutan tidak valid.')
  await pool.query(
    `UPDATE ${table} t SET sort_order = o.pos, updated_at = now()
     FROM unnest($1::bigint[]) WITH ORDINALITY AS o(id, pos) WHERE t.id = o.id`, [ids])
  return json({ ok: true })
}

const date = (v: unknown): Date | null => {
  if (!v) return null
  const d = new Date(String(v))
  if (Number.isNaN(d.getTime())) fail(400, 'Format waktu tidak valid.')
  return d
}

export async function saveLink(req: Request, id: number) {
  const b = await body(req)
  const title = text(b.title), subtitle = text(b.subtitle), url = text(b.url), image = text(b.image)
  const slug = slugify(text(b.slug)) || slugify(title)
  const starts = date(b.starts_at), ends = date(b.ends_at)
  if (!title) fail(400, 'Judul wajib diisi.')
  if (title.length > 60) fail(400, 'Judul maksimal 60 karakter.')
  if (subtitle.length > 100) fail(400, 'Keterangan maksimal 100 karakter.')
  if (!slug) fail(400, 'Slug wajib diisi.')
  if (!validURL(url)) fail(400, 'URL harus diawali https://, mailto:, atau tel:.')
  if (!validImage(image)) fail(400, 'Gambar harus berasal dari unggahan.')
  if (starts && ends && ends <= starts) fail(400, 'Waktu selesai harus setelah waktu mulai.')

  const cols = 'group_id, slug, title, subtitle, url, icon, image, is_featured, is_published, starts_at, ends_at'
  const values = '$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11'
  const args: unknown[] = [b.group_id || null, slug, title, subtitle, url, text(b.icon) || 'link', image, !!b.is_featured, !!b.is_published, starts, ends]
  const sql = id
    ? `UPDATE links SET (${cols}, updated_at) = (${values}, now()) WHERE id = $12 RETURNING *`
    : `INSERT INTO links (${cols}, sort_order) VALUES (${values}, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM links)) RETURNING *`
  return save(sql, id ? [...args, id] : args, 'Slug sudah dipakai tautan lain.')
}

export async function saveGroup(req: Request, id: number) {
  const name = text((await body(req)).name)
  if (!name || name.length > 60) fail(400, 'Nama kelompok wajib diisi, maksimal 60 karakter.')
  return id
    ? save(`UPDATE link_groups SET name = $1, updated_at = now() WHERE id = $2 RETURNING *`, [name, id], 'Kelompok sudah ada.')
    : save(`INSERT INTO link_groups (name, sort_order) VALUES ($1, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM link_groups)) RETURNING *`, [name], 'Kelompok sudah ada.')
}

export async function saveSocial(req: Request, id: number) {
  const b = await body(req)
  const platform = text(b.platform), url = text(b.url)
  if (!PLATFORMS.includes(platform)) fail(400, 'Platform tidak dikenal.')
  if (!validURL(url)) fail(400, 'URL harus diawali https://, mailto:, atau tel:.')
  const args: unknown[] = [platform, url, !!b.is_published]
  return id
    ? save(`UPDATE socials SET platform = $1, url = $2, is_published = $3, updated_at = now() WHERE id = $4 RETURNING *`, [...args, id], 'Data sudah ada.')
    : save(`INSERT INTO socials (platform, url, is_published, sort_order) VALUES ($1, $2, $3, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM socials)) RETURNING *`, args, 'Data sudah ada.')
}

export const getProfile = () => save(`SELECT * FROM profile WHERE id = 1`, [], '')

export async function saveProfile(req: Request) {
  const b = await body(req)
  const name = text(b.name), bio = text(b.bio), logo = text(b.logo), video = text(b.video_url)
  const whatsapp = normalizePhone(text(b.whatsapp))
  const t = b.theme || {}
  if (!name || name.length > 60) fail(400, 'Nama wajib diisi, maksimal 60 karakter.')
  if (bio.length > 160) fail(400, 'Bio maksimal 160 karakter.')
  if (!validImage(logo)) fail(400, 'Logo harus berasal dari unggahan.')
  if (whatsapp && (whatsapp.length < 9 || whatsapp.length > 15)) fail(400, 'Nomor WhatsApp tidak valid.')
  if (video && !validYoutube(video)) fail(400, 'Tautan video harus alamat YouTube (https://youtu.be/... atau https://youtube.com/watch?v=...).')
  for (const [label, c] of [['aksen', t.accent], ['judul', t.title], ['latar', t.background]]) {
    if (c && !validColor(c)) fail(400, `Warna ${label} tidak valid.`)
  }
  if (!['', 'rounded', 'pill', 'square'].includes(t.button_shape || '')) fail(400, 'Bentuk tombol tidak valid.')
  const order = t.order ?? []
  if (!Array.isArray(order) || order.length > 100 || !order.every((k) => /^(socials|featured|video|group:\d{1,15})$/.test(k))) fail(400, 'Urutan isi halaman tidak valid.')
  const theme = { accent: t.accent, title: t.title, background: t.background, button_shape: t.button_shape, order }
  return save(
    `UPDATE profile SET name = $1, bio = $2, logo = $3, whatsapp = $4, wa_message = $5, video_url = $6, theme = $7, updated_at = now()
     WHERE id = 1 RETURNING *`,
    [name, bio, logo, whatsapp, text(b.wa_message), video, JSON.stringify(theme)], '')
}
