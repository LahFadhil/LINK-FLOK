import { query } from '../core/db'
import { json } from '../core/http'
import { csvCell } from '../core/validate'

const days = (req: Request) => ({ '30': 30, '90': 90 })[new URL(req.url).searchParams.get('days') || ''] || 7
const TZ = `'Asia/Jakarta'`
// Awal rentang: pukul 00.00 pada (hari ini - (N-1)).
const SINCE = `date_trunc('day', now(), ${TZ}) - make_interval(days => $1::int - 1)`

export async function stats(req: Request) {
  const n = days(req)
  // visitor_hash berganti tiap hari, jadi "pengunjung" = pengunjung unik per hari.
  const [totals, daily, links, sources] = await Promise.all([
    query(`WITH e AS (SELECT type, visitor_hash, date_trunc('day', created_at, ${TZ}) AS d FROM events WHERE created_at >= ${SINCE}),
                v AS (SELECT DISTINCT d, visitor_hash FROM e WHERE type = 'view'),
                c AS (SELECT DISTINCT d, visitor_hash FROM e WHERE type = 'click')
           SELECT (SELECT COUNT(*) FROM e WHERE type = 'view') AS views,
                  (SELECT COUNT(*) FROM e WHERE type = 'click') AS clicks,
                  (SELECT COUNT(*) FROM v) AS visitors,
                  (SELECT COUNT(*) FROM v JOIN c USING (d, visitor_hash)) AS clicking_visitors`, [n]),
    query(`SELECT to_char(d AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS date,
                  COUNT(e.id) FILTER (WHERE e.type = 'view') AS views,
                  COUNT(e.id) FILTER (WHERE e.type = 'click') AS clicks
           FROM generate_series(${SINCE}, date_trunc('day', now(), ${TZ}), interval '1 day') AS d
           LEFT JOIN events e ON e.created_at >= d AND e.created_at < d + interval '1 day'
           GROUP BY d ORDER BY d`, [n]),
    query(`SELECT l.id, l.title, COUNT(e.id) AS clicks FROM links l
           LEFT JOIN events e ON e.link_id = l.id AND e.type = 'click' AND e.created_at >= ${SINCE}
           GROUP BY l.id ORDER BY clicks DESC, l.sort_order`, [n]),
    query(`SELECT COALESCE(NULLIF(referrer, ''), 'Langsung') AS source, COUNT(*) AS views FROM events
           WHERE type = 'view' AND created_at >= ${SINCE} GROUP BY 1 ORDER BY views DESC LIMIT 10`, [n])
  ])
  return json({ days: n, totals: totals[0], daily, links, sources })
}

export async function exportStats(req: Request) {
  const n = days(req)
  const rows = await query(
    `SELECT to_char(e.created_at AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS a, CASE e.type WHEN 'view' THEN 'Kunjungan' ELSE 'Klik' END AS b,
            COALESCE(l.title, '') AS c, COALESCE(NULLIF(e.referrer, ''), 'Langsung') AS d, e.device AS e, COUNT(*) AS f
     FROM events e LEFT JOIN links l ON l.id = e.link_id
     WHERE e.created_at >= ${SINCE} GROUP BY 1, 2, 3, 4, 5 ORDER BY 1 DESC, 2, 6 DESC`, [n])
  const lines = [['Tanggal', 'Jenis', 'Tautan', 'Sumber', 'Perangkat', 'Jumlah'], ...rows.map((r) => [r.a, r.b, r.c, r.d, r.e, r.f])]
  // BOM agar Excel membaca UTF-8.
  return new Response('\uFEFF' + lines.map((l) => l.map(csvCell).join(',')).join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="statistik-link-${n}hari.csv"` }
  })
}
