import { randomBytes } from 'node:crypto'
import sharp from 'sharp'
import { query } from '../core/db'
import { fail, json, type Session } from '../core/http'

const MAX = 2 * 1024 * 1024
const TYPES: Record<string, string> = { jpeg: 'jpg', png: 'png', webp: 'webp' }

/** Gambar diperkecil ke lebar 1200 px dan disimpan di database (hosting tidak punya disk permanen). */
export async function upload(req: Request, s: Session) {
  if (Number(req.headers.get('content-length')) > MAX + 65536) fail(413, 'Ukuran gambar maksimal 2 MB.')
  const file = (await req.formData().catch(() => null))?.get('file')
  if (!(file instanceof File)) return fail(400, 'File gambar tidak ditemukan.')
  if (file.size > MAX) fail(413, 'Ukuran gambar maksimal 2 MB.')
  let data: Buffer = Buffer.from(await file.arrayBuffer())
  let format = ''
  try {
    const img = sharp(data, { limitInputPixels: 40_000_000 })
    format = (await img.metadata()).format || ''
    if (TYPES[format]) {
      const out = await img.rotate().resize({ width: 1200, withoutEnlargement: true }).toBuffer()
      if (out.length < data.length) data = out
    }
  } catch {
    fail(400, 'File bukan gambar yang valid atau dimensinya terlalu besar.')
  }
  if (!TYPES[format]) fail(400, 'Format gambar harus JPG, PNG, atau WebP.')
  const month = new Date().toISOString().slice(0, 7).replace('-', '/')
  const path = `/uploads/${month}/${randomBytes(12).toString('hex')}.${TYPES[format]}`
  const [row] = await query(
    `INSERT INTO media (path, mime, size, uploaded_by, data) VALUES ($1, $2, $3, $4, $5) RETURNING id, path, mime, size`,
    [path, `image/${format}`, data.length, s.id, data])
  return json(row, 201)
}
