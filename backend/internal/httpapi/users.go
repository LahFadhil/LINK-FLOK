package httpapi

import (
	"context"
	"errors"
	"net/http"
	"net/mail"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"

	"floknet-link-api/internal/auth"
)

const sessionTTL = 12 * time.Hour

const userCols = `id, username, email, role, created_at, updated_at`

// handleLogin menerima username atau email.
func (s *Server) handleLogin(w http.ResponseWriter, r *http.Request) {
	if !s.loginLimit.allow(s.clientIP(r)) {
		writeErr(w, http.StatusTooManyRequests, "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.")
		return
	}
	var in struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if !decode(w, r, &in) {
		return
	}
	var (
		id                          int64
		username, email, hash, role string
	)
	err := s.pool.QueryRow(r.Context(),
		`SELECT id, username, email, password_hash, role FROM admin_users
		 WHERE lower(username) = lower($1) OR lower(email) = lower($1)`, strings.TrimSpace(in.Username)).
		Scan(&id, &username, &email, &hash, &role)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		serverErr(w, "login", err)
		return
	}
	if err != nil || !auth.CheckPassword(hash, in.Password) {
		writeErr(w, http.StatusUnauthorized, "Email atau password salah.")
		return
	}
	token, err := auth.IssueToken(s.cfg.JWTSecret, id, username, role, sessionTTL)
	if err != nil {
		serverErr(w, "buat token", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"token": token,
		"admin": map[string]any{"id": id, "username": username, "email": email, "role": role},
	})
}

func (s *Server) handleMe(w http.ResponseWriter, r *http.Request) {
	row, err := s.queryRow(r.Context(), `SELECT `+userCols+` FROM admin_users WHERE id = $1`, claimsFrom(r).AdminID())
	saved(w, row, err, "akun saya", "")
}

// validPassword: bcrypt hanya membaca 72 byte pertama.
func validPassword(p string) bool { return len(p) >= 8 && len(p) <= 72 }

const passwordRule = "Password minimal 8 karakter (maksimal 72)."

func (s *Server) handleChangePassword(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Old string `json:"old_password"`
		New string `json:"new_password"`
	}
	if !decode(w, r, &in) {
		return
	}
	id := claimsFrom(r).AdminID()
	var hash string
	if err := s.pool.QueryRow(r.Context(), `SELECT password_hash FROM admin_users WHERE id = $1`, id).Scan(&hash); err != nil {
		serverErr(w, "ganti password", err)
		return
	}
	if !auth.CheckPassword(hash, in.Old) {
		writeErr(w, http.StatusBadRequest, "Password lama salah.")
		return
	}
	if !validPassword(in.New) {
		writeErr(w, http.StatusBadRequest, passwordRule)
		return
	}
	newHash, err := auth.HashPassword(in.New)
	if err == nil {
		_, err = s.pool.Exec(r.Context(), `UPDATE admin_users SET password_hash = $1, updated_at = now() WHERE id = $2`, newHash, id)
	}
	if err != nil {
		serverErr(w, "ganti password", err)
		return
	}
	writeOK(w)
}

func (s *Server) handleListUsers(w http.ResponseWriter, r *http.Request) {
	s.respondList(w, r, "daftar pengguna", `SELECT `+userCols+` FROM admin_users ORDER BY id`)
}

// isLastSuperAdmin mencegah portal kehilangan satu-satunya Super Admin.
func (s *Server) isLastSuperAdmin(ctx context.Context, id int64) (bool, error) {
	var last bool
	err := s.pool.QueryRow(ctx,
		`SELECT EXISTS (SELECT 1 FROM admin_users WHERE id = $1 AND role = 'super_admin')
		    AND (SELECT COUNT(*) FROM admin_users WHERE role = 'super_admin') = 1`, id).Scan(&last)
	return last, err
}

func (s *Server) handleSaveUser(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(r)
	var in struct {
		Username string `json:"username"`
		Email    string `json:"email"`
		Password string `json:"password"`
		Role     string `json:"role"`
	}
	if !ok {
		writeErr(w, http.StatusBadRequest, "ID tidak valid.")
		return
	}
	if !decode(w, r, &in) {
		return
	}
	in.Username = strings.TrimSpace(in.Username)
	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	addr, mailErr := mail.ParseAddress(in.Email)
	switch {
	case len(in.Username) < 3 || strings.ContainsAny(in.Username, " @"):
		writeErr(w, http.StatusBadRequest, "Username minimal 3 karakter, tanpa spasi dan tanpa @.")
		return
	case mailErr != nil || addr.Address != in.Email:
		writeErr(w, http.StatusBadRequest, "Email tidak valid.")
		return
	case in.Role != auth.RoleSuperAdmin && in.Role != auth.RoleEditor:
		writeErr(w, http.StatusBadRequest, "Peran tidak valid.")
		return
	case (id == 0 || in.Password != "") && !validPassword(in.Password):
		writeErr(w, http.StatusBadRequest, passwordRule)
		return
	}
	if id > 0 && in.Role != auth.RoleSuperAdmin {
		last, err := s.isLastSuperAdmin(r.Context(), id)
		if err != nil {
			serverErr(w, "cek super admin", err)
			return
		}
		if last {
			writeErr(w, http.StatusBadRequest, "Harus ada minimal satu Super Admin.")
			return
		}
	}
	hash := ""
	if in.Password != "" {
		h, err := auth.HashPassword(in.Password)
		if err != nil {
			serverErr(w, "hash password", err)
			return
		}
		hash = h
	}
	q := `INSERT INTO admin_users (username, email, role, password_hash) VALUES ($1, $2, $3, $4) RETURNING ` + userCols
	args := []any{in.Username, in.Email, in.Role, hash}
	if id > 0 {
		q = `UPDATE admin_users SET username = $1, email = $2, role = $3,
		     password_hash = COALESCE(NULLIF($4, ''), password_hash), updated_at = now()
		     WHERE id = $5 RETURNING ` + userCols
		args = append(args, id)
	}
	row, err := s.queryRow(r.Context(), q, args...)
	saved(w, row, err, "simpan pengguna", "Username atau email sudah dipakai.")
}

func (s *Server) handleDeleteUser(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(r)
	if !ok || id == claimsFrom(r).AdminID() {
		writeErr(w, http.StatusBadRequest, "Akun sendiri tidak bisa dihapus.")
		return
	}
	s.handleDelete("admin_users")(w, r)
}
