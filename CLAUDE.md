# CLAUDE.md

Link Portal Floknet.id. Spesifikasi fitur: `PRD Link Portal Floknet.id.md`. PRD menyebut Vue + Go; atas permintaan pemilik, stack diganti **Next.js** agar bisa dipasang di Vercel (versi lama di branch `vue-go`). Semua teks UI, error API, komentar, dan README dalam **Bahasa Indonesia**. Perintah ada di `README.md`.

- Project Docker `floknet-link` (db :5435, web :5174) **harus tetap terpisah** dari `floknet-web`.
- Migrasi di `backend/database/migrations` dijalankan semua tiap build (`backend/database/migrate.mjs`), jadi wajib idempoten. Perubahan skema = file bernomor baru.
- Struktur: `frontend/` (komponen dan kode browser), `backend/` (API, layanan, database), `shared/` (tipe yang dipakai keduanya). `app/` hanya halaman dan pintu masuk rute Next.js.
- Rute API dan hak akses per peran ada di `backend/router.ts`; logikanya di `backend/services/`, utilitas (db, sesi, validasi) di `backend/core/`.
- `frontend/` tidak boleh mengimpor dari `backend/`; hanya halaman server di `app/` yang boleh.
- Serverless: tidak ada disk maupun memori bersama. Gambar disimpan di `media.data`, batas percobaan di tabel `rate_limits`.
- URL tujuan hanya `https`, `mailto`, `tel`. API publik tidak mengirim URL tautan; klik lewat `/go/{slug}`.
- `frontend/components/portal/PortalContent.tsx` dipakai halaman publik dan pratinjau admin.
- Zona waktu ditulis eksplisit di SQL (`Asia/Jakarta`), tidak bergantung pada setelan koneksi.
