import { query } from '@/backend/core/db'

export async function GET(req: Request) {
  const [m] = await query<{ data: Buffer; mime: string }>(`SELECT data, mime FROM media WHERE path = $1 AND data IS NOT NULL`, [new URL(req.url).pathname])
  if (!m) return new Response('Tidak ditemukan', { status: 404 })
  return new Response(new Uint8Array(m.data), {
    headers: { 'Content-Type': m.mime, 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' }
  })
}
