package httpapi

import (
	"bytes"
	"errors"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5"
)

// handleMediaFromDB melayani /uploads/... dari database (MEDIA_STORE=db).
func (s *Server) handleMediaFromDB(w http.ResponseWriter, r *http.Request) {
	var (
		data []byte
		mime string
	)
	err := s.pool.QueryRow(r.Context(),
		`SELECT data, mime FROM media WHERE path = $1 AND data IS NOT NULL`, r.URL.Path).Scan(&data, &mime)
	if errors.Is(err, pgx.ErrNoRows) {
		http.NotFound(w, r)
		return
	}
	if err != nil {
		serverErr(w, "baca media", err)
		return
	}
	w.Header().Set("Content-Type", mime)
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	http.ServeContent(w, r, "", time.Time{}, bytes.NewReader(data))
}
