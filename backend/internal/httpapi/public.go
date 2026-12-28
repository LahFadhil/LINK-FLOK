package httpapi

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"log"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5"
)

// Tautan yang boleh tampil: aktif dan berada dalam jadwalnya.
const liveLink = `is_published AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at > now())`

func (s *Server) handlePortal(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	profile, err := s.queryRow(ctx, `SELECT name, bio, logo, whatsapp, theme, video_url FROM profile WHERE id = 1`)
	if err != nil {
		serverErr(w, "portal profil", err)
		return
	}
	queries := map[string]string{
		"socials": `SELECT id, platform, url FROM socials WHERE is_published ORDER BY sort_order, id`,
		"groups":  `SELECT id, name FROM link_groups ORDER BY sort_order, id`,
		// URL tujuan sengaja tidak dikirim: semua klik lewat /go/{slug}.
		"links": `SELECT id, group_id, slug, title, subtitle, icon, image, is_featured FROM links
		          WHERE ` + liveLink + ` ORDER BY sort_order, id`,
	}
	out := Row{"profile": profile}
	for key, q := range queries {
		list, err := s.queryRows(ctx, q)
		if err != nil {
			serverErr(w, "portal "+key, err)
			return
		}
		out[key] = list
	}
	w.Header().Set("Cache-Control", "no-cache")
	writeJSON(w, http.StatusOK, out)
}

// visitorHash mengacak IP + browser dengan kunci yang berganti tiap hari; IP mentah tidak disimpan.
func (s *Server) visitorHash(r *http.Request) string {
	loc, err := time.LoadLocation("Asia/Jakarta")
	if err != nil {
		loc = time.UTC
	}
	mac := hmac.New(sha256.New, []byte(s.cfg.JWTSecret))
	mac.Write([]byte(time.Now().In(loc).Format("2006-01-02") + "|" + s.clientIP(r) + "|" + r.UserAgent()))
	return hex.EncodeToString(mac.Sum(nil))[:32]
}

func (s *Server) record(ctx context.Context, r *http.Request, kind string, linkID *int64, source string) {
	_, err := s.pool.Exec(ctx,
		`INSERT INTO events (type, link_id, referrer, device, visitor_hash) VALUES ($1, $2, $3, $4, $5)`,
		kind, linkID, source, deviceOf(r.UserAgent()), s.visitorHash(r))
	if err != nil {
		log.Printf("catat %s: %v", kind, err)
	}
}

func (s *Server) handleView(w http.ResponseWriter, r *http.Request) {
	if !s.viewLimit.allow(s.clientIP(r)) {
		writeErr(w, http.StatusTooManyRequests, "Terlalu banyak permintaan.")
		return
	}
	var body struct {
		Referrer string `json:"referrer"`
		Source   string `json:"source"` // dari ?utm_source=
	}
	if !decode(w, r, &body) {
		return
	}
	source := slugify(body.Source)
	if source == "" {
		source = hostOf(body.Referrer)
	}
	s.record(r.Context(), r, "view", nil, source)
	writeOK(w)
}

// handleGo mencatat klik lalu meneruskan ke tujuan yang tersimpan di database.
func (s *Server) handleGo(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	var (
		id           int64
		target, text string
	)
	err := s.pool.QueryRow(r.Context(),
		`SELECT l.id, l.url, COALESCE((SELECT wa_message FROM profile WHERE id = 1), '')
		 FROM links l WHERE l.slug = $1 AND `+liveLink, r.PathValue("slug")).Scan(&id, &target, &text)
	if errors.Is(err, pgx.ErrNoRows) {
		http.Redirect(w, r, "/", http.StatusFound)
		return
	}
	if err != nil {
		serverErr(w, "pengalihan", err)
		return
	}
	s.record(r.Context(), r, "click", &id, hostOf(r.Referer()))
	http.Redirect(w, r, withWAMessage(target, text), http.StatusFound)
}
