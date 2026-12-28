# CLAUDE.md

Link Portal Floknet.id. Spesifikasi: `PRD Link Portal Floknet.id.md`. Semua teks UI, error API, komentar, dan README dalam **Bahasa Indonesia**. Perintah ada di `README.md`.

- Project Docker `floknet-link` (db :5435, api :8081, web :5174) **harus tetap terpisah** dari `floknet-web`. Perubahan Go perlu `docker compose up -d --build`.
- Migrasi di `backend/internal/db/migrations` dijalankan semua tiap start, jadi wajib idempoten. Perubahan skema = file bernomor baru.
- Rute dan hak akses per peran ada di `internal/httpapi/server.go`; peran dibaca ulang dari database tiap permintaan.
- URL tujuan hanya `https`, `mailto`, `tel` (`validate.go`). API publik tidak mengirim URL tautan; klik lewat `/go/{slug}`.
- Store Pinia memegang data server; view tidak memanggil `api()` langsung (kecuali unggah gambar di `ImageField.vue`).
- `PortalContent.vue` dipakai halaman publik dan pratinjau admin.
- Hanya `/` yang diprerender (`vite-ssg`); `scripts/spa.mjs` membuat `spa.html` untuk URL lain (lihat `deploy/nginx.conf`).
