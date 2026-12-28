package httpapi

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"image"
	"image/jpeg"
	"image/png"
	"io"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"time"

	"golang.org/x/image/draw"
	_ "golang.org/x/image/webp" // dekoder WebP untuk memvalidasi gambar
)

// Lebar maksimal gambar yang disimpan. Gambar JPEG/PNG yang lebih besar diperkecil.
const maxImageWidth = 1200

// Batas piksel agar gambar "bom dekompresi" tidak menghabiskan memori.
const maxImagePixels = 40_000_000

var allowedMime = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

// handleUploadMedia menerima satu gambar (multipart, kolom "file"), maksimal 2 MB.
func (s *Server) handleUploadMedia(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxUpload+64<<10)
	file, _, err := r.FormFile("file")
	if err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			writeErr(w, http.StatusRequestEntityTooLarge, "Ukuran gambar maksimal 2 MB.")
			return
		}
		writeErr(w, http.StatusBadRequest, "File gambar tidak ditemukan.")
		return
	}
	defer file.Close()
	data, err := io.ReadAll(io.LimitReader(file, maxUpload+1))
	if err != nil {
		writeErr(w, http.StatusBadRequest, "Gagal membaca file.")
		return
	}
	if len(data) > maxUpload {
		writeErr(w, http.StatusRequestEntityTooLarge, "Ukuran gambar maksimal 2 MB.")
		return
	}
	mime := http.DetectContentType(data)
	ext, ok := allowedMime[mime]
	if !ok {
		writeErr(w, http.StatusBadRequest, "Format gambar harus JPG, PNG, atau WebP.")
		return
	}
	cfg, _, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || cfg.Width*cfg.Height > maxImagePixels {
		writeErr(w, http.StatusBadRequest, "File bukan gambar yang valid atau dimensinya terlalu besar.")
		return
	}
	if out, ok := compressImage(data, mime); ok {
		data = out
	}

	rnd := make([]byte, 8)
	_, _ = rand.Read(rnd)
	sub := time.Now().Format("2006/01")
	name := time.Now().Format("20060102") + "-" + hex.EncodeToString(rnd) + ext
	webPath := "/uploads/" + path.Join(sub, name)
	var stored []byte // hanya diisi bila gambar disimpan di database
	if s.cfg.MediaInDB {
		stored = data
	} else {
		dir := filepath.Join(s.cfg.UploadDir, filepath.FromSlash(sub))
		if err := os.MkdirAll(dir, 0o755); err != nil {
			serverErr(w, "buat folder upload", err)
			return
		}
		if err := os.WriteFile(filepath.Join(dir, name), data, 0o644); err != nil {
			serverErr(w, "simpan gambar", err)
			return
		}
	}
	row, err := s.queryRow(r.Context(),
		`INSERT INTO media (path, mime, size, uploaded_by, data) VALUES ($1, $2, $3, $4, $5)
		 RETURNING id, path, mime, size, uploaded_by, created_at, updated_at`,
		webPath, mime, len(data), claimsFrom(r).AdminID(), stored)
	if err != nil {
		serverErr(w, "catat media", err)
		return
	}
	writeJSON(w, http.StatusCreated, row)
}

// compressImage memperkecil gambar lebar dan menyimpan ulang JPEG/PNG.
// Hasil hanya dipakai bila lebih kecil dari file asli. WebP disimpan apa adanya.
func compressImage(data []byte, mime string) ([]byte, bool) {
	if mime == "image/webp" {
		return nil, false
	}
	img, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, false
	}
	b := img.Bounds()
	if b.Dx() > maxImageWidth {
		h := b.Dy() * maxImageWidth / b.Dx()
		dst := image.NewRGBA(image.Rect(0, 0, maxImageWidth, h))
		draw.CatmullRom.Scale(dst, dst.Bounds(), img, b, draw.Over, nil)
		img = dst
	}
	var buf bytes.Buffer
	if mime == "image/jpeg" {
		err = jpeg.Encode(&buf, img, &jpeg.Options{Quality: 82})
	} else {
		err = (&png.Encoder{CompressionLevel: png.BestCompression}).Encode(&buf, img)
	}
	if err != nil || buf.Len() >= len(data) {
		return nil, false
	}
	return buf.Bytes(), true
}
