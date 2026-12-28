package httpapi

import (
	"encoding/csv"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"time"
)

func statDays(r *http.Request) int {
	switch r.URL.Query().Get("days") {
	case "30":
		return 30
	case "90":
		return 90
	}
	return 7
}

// Awal rentang: pukul 00.00 pada (hari ini - (N-1)), zona waktu koneksi (Asia/Jakarta).
const since = `date_trunc('day', now()) - make_interval(days => $1 - 1)`

func (s *Server) handleStats(w http.ResponseWriter, r *http.Request) {
	ctx, days := r.Context(), statDays(r)
	// visitor_hash berganti tiap hari, jadi "pengunjung" = pengunjung unik per hari.
	totals, err := s.queryRow(ctx, `
		WITH e AS (SELECT type, visitor_hash, date_trunc('day', created_at) AS d FROM events WHERE created_at >= `+since+`),
		     v AS (SELECT DISTINCT d, visitor_hash FROM e WHERE type = 'view'),
		     c AS (SELECT DISTINCT d, visitor_hash FROM e WHERE type = 'click')
		SELECT (SELECT COUNT(*) FROM e WHERE type = 'view')  AS views,
		       (SELECT COUNT(*) FROM e WHERE type = 'click') AS clicks,
		       (SELECT COUNT(*) FROM v) AS visitors,
		       (SELECT COUNT(*) FROM v JOIN c USING (d, visitor_hash)) AS clicking_visitors`, days)
	if err != nil {
		serverErr(w, "statistik total", err)
		return
	}
	queries := map[string]string{
		"daily": `SELECT to_char(d, 'YYYY-MM-DD') AS date,
		                 COUNT(e.id) FILTER (WHERE e.type = 'view')  AS views,
		                 COUNT(e.id) FILTER (WHERE e.type = 'click') AS clicks
		          FROM generate_series(` + since + `, date_trunc('day', now()), interval '1 day') AS d
		          LEFT JOIN events e ON e.created_at >= d AND e.created_at < d + interval '1 day'
		          GROUP BY d ORDER BY d`,
		"links": `SELECT l.id, l.title, COUNT(e.id) AS clicks FROM links l
		          LEFT JOIN events e ON e.link_id = l.id AND e.type = 'click' AND e.created_at >= ` + since + `
		          GROUP BY l.id ORDER BY clicks DESC, l.sort_order`,
		"sources": `SELECT COALESCE(NULLIF(referrer, ''), 'Langsung') AS source, COUNT(*) AS views FROM events
		            WHERE type = 'view' AND created_at >= ` + since + ` GROUP BY 1 ORDER BY views DESC LIMIT 10`,
	}
	out := Row{"days": days, "totals": totals}
	for key, q := range queries {
		list, err := s.queryRows(ctx, q, days)
		if err != nil {
			serverErr(w, "statistik "+key, err)
			return
		}
		out[key] = list
	}
	writeJSON(w, http.StatusOK, out)
}

func (s *Server) handleExportStats(w http.ResponseWriter, r *http.Request) {
	days := statDays(r)
	rows, err := s.pool.Query(r.Context(), `
		SELECT to_char(e.created_at, 'YYYY-MM-DD'), CASE e.type WHEN 'view' THEN 'Kunjungan' ELSE 'Klik' END,
		       COALESCE(l.title, ''), COALESCE(NULLIF(e.referrer, ''), 'Langsung'), e.device, COUNT(*)
		FROM events e LEFT JOIN links l ON l.id = e.link_id
		WHERE e.created_at >= `+since+`
		GROUP BY 1, 2, 3, 4, 5 ORDER BY 1 DESC, 2, 6 DESC`, days)
	if err != nil {
		serverErr(w, "ekspor statistik", err)
		return
	}
	defer rows.Close()
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	w.Header().Set("Content-Disposition",
		fmt.Sprintf(`attachment; filename="statistik-link-%dhari-%s.csv"`, days, time.Now().Format("20060102")))
	_, _ = w.Write([]byte("\xEF\xBB\xBF")) // BOM agar Excel membaca UTF-8
	cw := csv.NewWriter(w)
	_ = cw.Write([]string{"Tanggal", "Jenis", "Tautan", "Sumber", "Perangkat", "Jumlah"})
	for rows.Next() {
		v := make([]string, 5)
		var n int64
		if err := rows.Scan(&v[0], &v[1], &v[2], &v[3], &v[4], &n); err != nil {
			log.Printf("ekspor statistik: %v", err)
			break
		}
		_ = cw.Write([]string{v[0], v[1], csvSafe(v[2]), csvSafe(v[3]), v[4], strconv.FormatInt(n, 10)})
	}
	cw.Flush()
}
