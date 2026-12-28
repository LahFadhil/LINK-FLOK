import type { Portal } from '@/shared/types'
import { pool, query } from '../core/db'
import { allow, body, clientIp, fail, hmac, json } from '../core/http'
import { deviceOf, hostOf, slugify, withWAMessage } from '../core/validate'

// Tautan yang boleh tampil: aktif dan berada dalam jadwalnya.
const LIVE = `is_published AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at > now())`

export async function getPortal(): Promise<Portal> {
  const [profile, socials, groups, links] = await Promise.all([
    query(`SELECT name, bio, logo, whatsapp, theme, video_url FROM profile WHERE id = 1`),
    query(`SELECT id, platform, url FROM socials WHERE is_published ORDER BY sort_order, id`),
    query(`SELECT id, name FROM link_groups ORDER BY sort_order, id`),
    // URL tujuan sengaja tidak dikirim: semua klik lewat /go/{slug}.
    query(`SELECT id, group_id, slug, title, subtitle, icon, image, is_featured FROM links WHERE ${LIVE} ORDER BY sort_order, id`)
  ])
  return { profile: profile[0], socials, groups, links } as unknown as Portal
}

async function record(req: Request, type: 'view' | 'click', linkId: number | null, source: string) {
  const ua = req.headers.get('user-agent') || ''
  // Kunci berganti tiap hari; IP mentah tidak disimpan.
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
  await pool
    .query(`INSERT INTO events (type, link_id, referrer, device, visitor_hash) VALUES ($1, $2, $3, $4, $5)`,
      [type, linkId, source, deviceOf(ua), hmac(`${day}|${clientIp(req)}|${ua}`)])
    .catch((e) => console.error('catat', type, e))
}

export async function recordView(req: Request) {
  if (!(await allow(req, 'view', 60, 60))) fail(429, 'Terlalu banyak permintaan.')
  const b = await body(req)
  await record(req, 'view', null, slugify(String(b.source || '')) || hostOf(String(b.referrer || '')))
  return json({ ok: true })
}

/** Mencatat klik lalu meneruskan ke tujuan yang tersimpan di database. */
export async function go(req: Request, slug: string): Promise<Response> {
  const [link] = await query<{ id: number; url: string; message: string }>(
    `SELECT id, url, COALESCE((SELECT wa_message FROM profile WHERE id = 1), '') AS message
     FROM links WHERE slug = $1 AND ${LIVE}`, [slug])
  if (link) await record(req, 'click', link.id, hostOf(req.headers.get('referer') || ''))
  return new Response(null, {
    status: 302,
    headers: { Location: link ? withWAMessage(link.url, link.message) : '/', 'Cache-Control': 'no-store' }
  })
}
