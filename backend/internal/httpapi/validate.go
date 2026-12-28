package httpapi

import (
	"net/url"
	"regexp"
	"strings"
)

// validURL hanya menerima https, mailto, dan tel.
func validURL(raw string) bool {
	u, err := url.Parse(raw)
	if err != nil || len(raw) > 2000 || strings.ContainsAny(raw, " \r\n\t") {
		return false
	}
	switch u.Scheme {
	case "https":
		return u.Hostname() != "" && u.User == nil
	case "mailto", "tel":
		return u.Opaque != ""
	}
	return false
}

// validImage menerima path lokal (hasil unggah atau aset frontend), bukan alamat luar.
func validImage(p string) bool {
	return p == "" || (strings.HasPrefix(p, "/") && !strings.HasPrefix(p, "//") && !strings.ContainsAny(p, "\\ \"'"))
}

var youtubeRe = regexp.MustCompile(`^https://(www\.|m\.)?(youtube\.com/(watch\?v=|shorts/|embed/)|youtu\.be/)[A-Za-z0-9_-]{11}([?&#].*)?$`)

var colorRe = regexp.MustCompile(`^#[0-9A-Fa-f]{6}$`)

var nonSlug = regexp.MustCompile(`[^a-z0-9]+`)

func slugify(s string) string {
	s = strings.Trim(nonSlug.ReplaceAllString(strings.ToLower(s), "-"), "-")
	if len(s) > 60 {
		s = strings.Trim(s[:60], "-")
	}
	return s
}

// withWAMessage menambahkan pesan pembuka ke tautan wa.me yang belum punya parameter text.
func withWAMessage(raw, message string) string {
	u, err := url.Parse(raw)
	if err != nil || message == "" || u.Host != "wa.me" {
		return raw
	}
	q := u.Query()
	if q.Get("text") != "" {
		return raw
	}
	q.Set("text", message)
	u.RawQuery = strings.ReplaceAll(q.Encode(), "+", "%20")
	return u.String()
}

var digits = regexp.MustCompile(`\D`)

// normalizePhone mengubah 08xx / +62 8xx menjadi 628xx.
func normalizePhone(s string) string {
	d := digits.ReplaceAllString(s, "")
	if rest, ok := strings.CutPrefix(d, "0"); ok {
		return "62" + rest
	}
	return d
}

// hostOf mengambil nama host dari referrer; alamat lengkap tidak disimpan.
func hostOf(ref string) string {
	u, err := url.Parse(ref)
	if err != nil {
		return ""
	}
	h := strings.TrimPrefix(strings.ToLower(u.Hostname()), "www.")
	if len(h) > 100 {
		return h[:100]
	}
	return h
}

func deviceOf(userAgent string) string {
	ua := strings.ToLower(userAgent)
	switch {
	case strings.Contains(ua, "ipad") || strings.Contains(ua, "tablet"):
		return "tablet"
	case strings.Contains(ua, "mobi") || strings.Contains(ua, "android"):
		return "hp"
	default:
		return "desktop"
	}
}

// csvSafe mencegah isi sel dijalankan sebagai rumus oleh Excel.
func csvSafe(s string) string {
	if s != "" && strings.ContainsRune("=+-@\t\r", rune(s[0])) {
		return "'" + s
	}
	return s
}
