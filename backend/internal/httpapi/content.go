package httpapi

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
)

var platforms = []string{"instagram", "youtube", "pinterest", "tiktok", "facebook", "linkedin", "whatsapp", "website"}

// saved menulis baris hasil INSERT/UPDATE, atau pesan error yang sesuai.
func saved(w http.ResponseWriter, row Row, err error, where, conflictMsg string) {
	switch {
	case errors.Is(err, pgx.ErrNoRows):
		writeErr(w, http.StatusNotFound, "Data tidak ditemukan.")
	case pgCode(err) == "23505":
		writeErr(w, http.StatusConflict, conflictMsg)
	case pgCode(err) == "23503":
		writeErr(w, http.StatusBadRequest, "Kelompok tidak ditemukan.")
	case err != nil:
		serverErr(w, where, err)
	default:
		writeJSON(w, http.StatusOK, row)
	}
}

// handleDelete: nama tabel hanya berasal dari tabel rute, bukan dari pengguna.
func (s *Server) handleDelete(table string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(r)
		if !ok {
			writeErr(w, http.StatusBadRequest, "ID tidak valid.")
			return
		}
		tag, err := s.pool.Exec(r.Context(), `DELETE FROM `+table+` WHERE id = $1`, id)
		if err != nil {
			serverErr(w, "hapus "+table, err)
			return
		}
		if tag.RowsAffected() == 0 {
			writeErr(w, http.StatusNotFound, "Data tidak ditemukan.")
			return
		}
		writeOK(w)
	}
}

// handleOrder menyimpan urutan sesuai posisi id dalam daftar.
func (s *Server) handleOrder(table string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			IDs []int64 `json:"ids"`
		}
		if !decode(w, r, &body) {
			return
		}
		_, err := s.pool.Exec(r.Context(),
			`UPDATE `+table+` t SET sort_order = o.pos, updated_at = now()
			 FROM unnest($1::bigint[]) WITH ORDINALITY AS o(id, pos) WHERE t.id = o.id`, body.IDs)
		if err != nil {
			serverErr(w, "urutkan "+table, err)
			return
		}
		writeOK(w)
	}
}

// ===== Tautan =====

type linkInput struct {
	GroupID     *int64     `json:"group_id"`
	Slug        string     `json:"slug"`
	Title       string     `json:"title"`
	Subtitle    string     `json:"subtitle"`
	URL         string     `json:"url"`
	Icon        string     `json:"icon"`
	Image       string     `json:"image"`
	IsFeatured  bool       `json:"is_featured"`
	IsPublished bool       `json:"is_published"`
	StartsAt    *time.Time `json:"starts_at"`
	EndsAt      *time.Time `json:"ends_at"`
}

func (in *linkInput) validate() string {
	in.Title = strings.TrimSpace(in.Title)
	in.Subtitle = strings.TrimSpace(in.Subtitle)
	in.URL = strings.TrimSpace(in.URL)
	if in.Slug = slugify(in.Slug); in.Slug == "" {
		in.Slug = slugify(in.Title)
	}
	switch {
	case in.Title == "":
		return "Judul wajib diisi."
	case utf8.RuneCountInString(in.Title) > 60:
		return "Judul maksimal 60 karakter."
	case utf8.RuneCountInString(in.Subtitle) > 100:
		return "Keterangan maksimal 100 karakter."
	case in.Slug == "":
		return "Slug wajib diisi."
	case !validURL(in.URL):
		return "URL harus diawali https://, mailto:, atau tel:."
	case !validImage(in.Image):
		return "Gambar harus berasal dari unggahan."
	case in.StartsAt != nil && in.EndsAt != nil && !in.EndsAt.After(*in.StartsAt):
		return "Waktu selesai harus setelah waktu mulai."
	}
	if in.Icon == "" {
		in.Icon = "link"
	}
	return ""
}

func (s *Server) handleListLinks(w http.ResponseWriter, r *http.Request) {
	s.respondList(w, r, "daftar tautan", `SELECT * FROM links ORDER BY sort_order, id`)
}

func (s *Server) handleSaveLink(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(r)
	var in linkInput
	if !ok {
		writeErr(w, http.StatusBadRequest, "ID tidak valid.")
		return
	}
	if !decode(w, r, &in) {
		return
	}
	if msg := in.validate(); msg != "" {
		writeErr(w, http.StatusBadRequest, msg)
		return
	}
	args := []any{in.GroupID, in.Slug, in.Title, in.Subtitle, in.URL, in.Icon, in.Image, in.IsFeatured, in.IsPublished, in.StartsAt, in.EndsAt}
	const cols = `group_id, slug, title, subtitle, url, icon, image, is_featured, is_published, starts_at, ends_at`
	q := `INSERT INTO links (` + cols + `, sort_order)
	      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM links)) RETURNING *`
	if id > 0 {
		q = `UPDATE links SET (` + cols + `, updated_at) = ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, now()) WHERE id = $12 RETURNING *`
		args = append(args, id)
	}
	row, err := s.queryRow(r.Context(), q, args...)
	saved(w, row, err, "simpan tautan", "Slug sudah dipakai tautan lain.")
}

// ===== Kelompok =====

func (s *Server) handleListGroups(w http.ResponseWriter, r *http.Request) {
	s.respondList(w, r, "daftar kelompok", `SELECT * FROM link_groups ORDER BY sort_order, id`)
}

func (s *Server) handleSaveGroup(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(r)
	var in struct {
		Name string `json:"name"`
	}
	if !ok {
		writeErr(w, http.StatusBadRequest, "ID tidak valid.")
		return
	}
	if !decode(w, r, &in) {
		return
	}
	in.Name = strings.TrimSpace(in.Name)
	if in.Name == "" || utf8.RuneCountInString(in.Name) > 60 {
		writeErr(w, http.StatusBadRequest, "Nama kelompok wajib diisi, maksimal 60 karakter.")
		return
	}
	q := `INSERT INTO link_groups (name, sort_order) VALUES ($1, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM link_groups)) RETURNING *`
	args := []any{in.Name}
	if id > 0 {
		q = `UPDATE link_groups SET name = $1, updated_at = now() WHERE id = $2 RETURNING *`
		args = append(args, id)
	}
	row, err := s.queryRow(r.Context(), q, args...)
	saved(w, row, err, "simpan kelompok", "Kelompok sudah ada.")
}

// ===== Ikon media sosial =====

func (s *Server) handleListSocials(w http.ResponseWriter, r *http.Request) {
	s.respondList(w, r, "daftar sosial", `SELECT * FROM socials ORDER BY sort_order, id`)
}

func (s *Server) handleSaveSocial(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(r)
	var in struct {
		Platform    string `json:"platform"`
		URL         string `json:"url"`
		IsPublished bool   `json:"is_published"`
	}
	if !ok {
		writeErr(w, http.StatusBadRequest, "ID tidak valid.")
		return
	}
	if !decode(w, r, &in) {
		return
	}
	in.URL = strings.TrimSpace(in.URL)
	if !slices.Contains(platforms, in.Platform) {
		writeErr(w, http.StatusBadRequest, "Platform tidak dikenal.")
		return
	}
	if !validURL(in.URL) {
		writeErr(w, http.StatusBadRequest, "URL harus diawali https://, mailto:, atau tel:.")
		return
	}
	q := `INSERT INTO socials (platform, url, is_published, sort_order)
	      VALUES ($1, $2, $3, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM socials)) RETURNING *`
	args := []any{in.Platform, in.URL, in.IsPublished}
	if id > 0 {
		q = `UPDATE socials SET platform = $1, url = $2, is_published = $3, updated_at = now() WHERE id = $4 RETURNING *`
		args = append(args, id)
	}
	row, err := s.queryRow(r.Context(), q, args...)
	saved(w, row, err, "simpan sosial", "Data sudah ada.")
}

// ===== Profil dan tampilan =====

type theme struct {
	Accent      string `json:"accent,omitempty"`
	Title       string `json:"title,omitempty"`
	Background  string `json:"background,omitempty"`
	ButtonShape string `json:"button_shape,omitempty"`
}

func (s *Server) handleGetProfile(w http.ResponseWriter, r *http.Request) {
	row, err := s.queryRow(r.Context(), `SELECT * FROM profile WHERE id = 1`)
	saved(w, row, err, "baca profil", "")
}

func (s *Server) handleSaveProfile(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Name      string `json:"name"`
		Bio       string `json:"bio"`
		Logo      string `json:"logo"`
		Whatsapp  string `json:"whatsapp"`
		WAMessage string `json:"wa_message"`
		VideoURL  string `json:"video_url"`
		Theme     theme  `json:"theme"`
	}
	if !decode(w, r, &in) {
		return
	}
	in.Name = strings.TrimSpace(in.Name)
	in.Bio = strings.TrimSpace(in.Bio)
	in.VideoURL = strings.TrimSpace(in.VideoURL)
	in.Whatsapp = normalizePhone(in.Whatsapp)
	msg := ""
	switch {
	case in.Name == "" || utf8.RuneCountInString(in.Name) > 60:
		msg = "Nama wajib diisi, maksimal 60 karakter."
	case utf8.RuneCountInString(in.Bio) > 160:
		msg = "Bio maksimal 160 karakter."
	case !validImage(in.Logo):
		msg = "Logo harus berasal dari unggahan."
	case in.Whatsapp != "" && (len(in.Whatsapp) < 9 || len(in.Whatsapp) > 15):
		msg = "Nomor WhatsApp tidak valid."
	case in.VideoURL != "" && !youtubeRe.MatchString(in.VideoURL):
		msg = "Tautan video harus alamat YouTube (https://youtu.be/... atau https://youtube.com/watch?v=...)."
	}
	for name, c := range map[string]string{"aksen": in.Theme.Accent, "judul": in.Theme.Title, "latar": in.Theme.Background} {
		if c != "" && !colorRe.MatchString(c) {
			msg = fmt.Sprintf("Warna %s tidak valid.", name)
		}
	}
	if !slices.Contains([]string{"", "rounded", "pill", "square"}, in.Theme.ButtonShape) {
		msg = "Bentuk tombol tidak valid."
	}
	if msg != "" {
		writeErr(w, http.StatusBadRequest, msg)
		return
	}
	themeJSON, err := json.Marshal(in.Theme)
	if err != nil {
		serverErr(w, "tema", err)
		return
	}
	row, err := s.queryRow(r.Context(),
		`UPDATE profile SET name = $1, bio = $2, logo = $3, whatsapp = $4, wa_message = $5, video_url = $6, theme = $7, updated_at = now()
		 WHERE id = 1 RETURNING *`,
		in.Name, in.Bio, in.Logo, in.Whatsapp, in.WAMessage, in.VideoURL, string(themeJSON))
	saved(w, row, err, "simpan profil", "")
}
