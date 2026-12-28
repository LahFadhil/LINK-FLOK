// Package httpapi berisi rute dan handler REST API.
package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"floknet-link-api/internal/auth"
)

const (
	maxBody   = 1 << 20 // 1 MB
	maxUpload = 2 << 20 // 2 MB per gambar
)

// Config berisi pengaturan server dari environment.
type Config struct {
	JWTSecret   string
	UploadDir   string
	CORSOrigins []string
	MediaInDB   bool // simpan gambar di database, bukan di folder upload
	// ClientIPHeader: header berisi IP pengunjung yang diisi proxy. Kosong berarti X-Real-IP (Nginx).
	ClientIPHeader string
}

// Server membungkus dependency handler HTTP.
type Server struct {
	pool       *pgxpool.Pool
	cfg        Config
	loginLimit *rateLimiter
	viewLimit  *rateLimiter
}

// New membuat server API baru.
func New(pool *pgxpool.Pool, cfg Config) *Server {
	return &Server{
		pool:       pool,
		cfg:        cfg,
		loginLimit: newRateLimiter(10, 15*time.Minute),
		viewLimit:  newRateLimiter(60, time.Minute),
	}
}

// Handler mengembalikan router HTTP lengkap dengan middleware CORS.
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/v1/health", s.handleHealth)
	mux.HandleFunc("GET /ping", handlePing)
	if s.cfg.MediaInDB {
		mux.HandleFunc("GET /uploads/", s.handleMediaFromDB)
	} else {
		mux.Handle("GET /uploads/", http.StripPrefix("/uploads/", noDirListing(http.FileServer(http.Dir(s.cfg.UploadDir)))))
	}

	// Publik
	mux.HandleFunc("GET /api/v1/public/portal", s.handlePortal)
	mux.HandleFunc("POST /api/v1/public/views", s.handleView)
	mux.HandleFunc("GET /go/{slug}", s.handleGo)
	mux.HandleFunc("POST /api/v1/auth/login", s.handleLogin)

	// Admin: Super Admin dan Editor
	editor := func(pattern string, h http.HandlerFunc) { mux.HandleFunc(pattern, s.requireAuth(h)) }
	editor("GET /api/v1/admin/me", s.handleMe)
	editor("PUT /api/v1/admin/password", s.handleChangePassword)
	editor("GET /api/v1/admin/links", s.handleListLinks)
	editor("POST /api/v1/admin/links", s.handleSaveLink)
	editor("PUT /api/v1/admin/links/{id}", s.handleSaveLink)
	editor("DELETE /api/v1/admin/links/{id}", s.handleDelete("links"))
	editor("PUT /api/v1/admin/links/order", s.handleOrder("links"))
	editor("GET /api/v1/admin/link-groups", s.handleListGroups)
	editor("POST /api/v1/admin/link-groups", s.handleSaveGroup)
	editor("PUT /api/v1/admin/link-groups/{id}", s.handleSaveGroup)
	editor("DELETE /api/v1/admin/link-groups/{id}", s.handleDelete("link_groups"))
	editor("PUT /api/v1/admin/link-groups/order", s.handleOrder("link_groups"))
	editor("POST /api/v1/admin/media", s.handleUploadMedia)
	editor("GET /api/v1/admin/stats", s.handleStats)
	editor("GET /api/v1/admin/stats/export", s.handleExportStats)

	// Admin: khusus Super Admin
	super := func(pattern string, h http.HandlerFunc) {
		mux.HandleFunc(pattern, s.requireRole(auth.RoleSuperAdmin, h))
	}
	super("GET /api/v1/admin/profile", s.handleGetProfile)
	super("PUT /api/v1/admin/profile", s.handleSaveProfile)
	super("GET /api/v1/admin/socials", s.handleListSocials)
	super("POST /api/v1/admin/socials", s.handleSaveSocial)
	super("PUT /api/v1/admin/socials/{id}", s.handleSaveSocial)
	super("DELETE /api/v1/admin/socials/{id}", s.handleDelete("socials"))
	super("PUT /api/v1/admin/socials/order", s.handleOrder("socials"))
	super("GET /api/v1/admin/users", s.handleListUsers)
	super("POST /api/v1/admin/users", s.handleSaveUser)
	super("PUT /api/v1/admin/users/{id}", s.handleSaveUser)
	super("DELETE /api/v1/admin/users/{id}", s.handleDeleteUser)

	return s.withCORS(mux)
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := s.pool.Ping(ctx); err != nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "error", "db": "tidak terhubung"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "db": "ok"})
}

// handlePing sengaja tidak menyentuh database agar ping berkala tidak membangunkan database.
func handlePing(w http.ResponseWriter, _ *http.Request) { writeOK(w) }

// withCORS hanya mengizinkan origin yang terdaftar di CORS_ORIGINS (bukan "*").
func (s *Server) withCORS(next http.Handler) http.Handler {
	allowed := map[string]bool{}
	for _, o := range s.cfg.CORSOrigins {
		allowed[strings.TrimRight(o, "/")] = true
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if origin := r.Header.Get("Origin"); origin != "" && allowed[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		}
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func noDirListing(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "" || strings.HasSuffix(r.URL.Path, "/") {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		next.ServeHTTP(w, r)
	})
}

type claimsKey struct{}

// requireAuth memeriksa token, lalu membaca ulang peran dari database agar akun yang
// dihapus atau diturunkan perannya langsung kehilangan akses.
func (s *Server) requireAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		raw, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !ok {
			writeErr(w, http.StatusUnauthorized, "Sesi tidak ditemukan. Silakan masuk kembali.")
			return
		}
		claims, err := auth.ParseToken(s.cfg.JWTSecret, strings.TrimSpace(raw))
		if err != nil {
			writeErr(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
			return
		}
		err = s.pool.QueryRow(r.Context(), `SELECT role FROM admin_users WHERE id = $1`, claims.AdminID()).Scan(&claims.Role)
		if errors.Is(err, pgx.ErrNoRows) {
			writeErr(w, http.StatusUnauthorized, "Akun tidak ditemukan. Silakan masuk kembali.")
			return
		}
		if err != nil {
			serverErr(w, "cek sesi", err)
			return
		}
		next(w, r.WithContext(context.WithValue(r.Context(), claimsKey{}, claims)))
	}
}

// requireRole seperti requireAuth, tetapi peran admin juga harus sesuai.
func (s *Server) requireRole(role string, next http.HandlerFunc) http.HandlerFunc {
	return s.requireAuth(func(w http.ResponseWriter, r *http.Request) {
		if claimsFrom(r).Role != role {
			writeErr(w, http.StatusForbidden, "Hanya Super Admin yang dapat melakukan tindakan ini.")
			return
		}
		next(w, r)
	})
}

func claimsFrom(r *http.Request) *auth.Claims {
	c, _ := r.Context().Value(claimsKey{}).(*auth.Claims)
	return c
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("tulis respons JSON: %v", err)
	}
}

func writeOK(w http.ResponseWriter) { writeJSON(w, http.StatusOK, map[string]bool{"ok": true}) }

func writeErr(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func serverErr(w http.ResponseWriter, where string, err error) {
	log.Printf("%s: %v", where, err)
	writeErr(w, http.StatusInternalServerError, "Terjadi kesalahan pada server. Coba lagi.")
}

// decode membaca body JSON; bila gagal, respons 400 sudah dikirim.
func decode(w http.ResponseWriter, r *http.Request, dst any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, maxBody)
	if err := json.NewDecoder(r.Body).Decode(dst); err != nil {
		writeErr(w, http.StatusBadRequest, "Format data tidak valid.")
		return false
	}
	return true
}

// pathID membaca {id} dari URL. Rute tanpa {id} menghasilkan 0 (data baru).
func pathID(r *http.Request) (int64, bool) {
	raw := r.PathValue("id")
	if raw == "" {
		return 0, true
	}
	id, err := strconv.ParseInt(raw, 10, 64)
	return id, err == nil && id > 0
}

// Row adalah satu baris hasil query dalam bentuk JSON (kunci = nama kolom).
// Kolom waktu diubah menjadi epoch milidetik sesuai kontrak frontend.
type Row = map[string]any

func (s *Server) queryRows(ctx context.Context, sql string, args ...any) ([]Row, error) {
	rows, err := s.pool.Query(ctx, sql, args...)
	if err != nil {
		return nil, err
	}
	list, err := pgx.CollectRows(rows, pgx.RowToMap)
	if err != nil {
		return nil, err
	}
	if list == nil {
		list = []Row{}
	}
	for _, m := range list {
		for k, v := range m {
			if t, ok := v.(time.Time); ok {
				m[k] = t.UnixMilli()
			}
		}
	}
	return list, nil
}

// queryRow mengembalikan pgx.ErrNoRows bila tidak ada hasil.
func (s *Server) queryRow(ctx context.Context, sql string, args ...any) (Row, error) {
	list, err := s.queryRows(ctx, sql, args...)
	if err != nil {
		return nil, err
	}
	if len(list) == 0 {
		return nil, pgx.ErrNoRows
	}
	return list[0], nil
}

// respondList menulis hasil query sebagai array JSON.
func (s *Server) respondList(w http.ResponseWriter, r *http.Request, where, sql string) {
	list, err := s.queryRows(r.Context(), sql)
	if err != nil {
		serverErr(w, where, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func pgCode(err error) string {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		return pgErr.Code
	}
	return ""
}

// clientIP mengambil IP pengunjung dari header yang diisi proxy di depan API.
func (s *Server) clientIP(r *http.Request) string {
	name := s.cfg.ClientIPHeader
	if name == "" {
		name = "X-Real-IP"
	}
	// Bila berisi daftar (X-Forwarded-For), alamat pertama adalah pengunjung.
	first, _, _ := strings.Cut(r.Header.Get(name), ",")
	if ip := strings.TrimSpace(first); ip != "" {
		return ip
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

// rateLimiter membatasi jumlah permintaan per kunci dalam jendela waktu tertentu (di memori).
type rateLimiter struct {
	mu     sync.Mutex
	max    int
	window time.Duration
	hits   map[string][]time.Time
}

func newRateLimiter(max int, window time.Duration) *rateLimiter {
	return &rateLimiter{max: max, window: window, hits: map[string][]time.Time{}}
}

func (l *rateLimiter) allow(key string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now()
	cutoff := now.Add(-l.window)
	kept := l.hits[key][:0]
	for _, t := range l.hits[key] {
		if t.After(cutoff) {
			kept = append(kept, t)
		}
	}
	if len(kept) >= l.max {
		l.hits[key] = kept
		return false
	}
	l.hits[key] = append(kept, now)
	if len(l.hits) > 10000 { // cegah memori membengkak
		for k, v := range l.hits {
			if len(v) == 0 || v[len(v)-1].Before(cutoff) {
				delete(l.hits, k)
			}
		}
	}
	return true
}
