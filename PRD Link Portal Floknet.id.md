# PRD Link Portal Floknet.id

Dec 28, 2026 · @Fadhilah Ilham

## Ringkasan

Link Portal Floknet.id (usulan alamat: `link.floknet.id`) adalah satu halaman gaya Linktree yang mengumpulkan semua media sosial dan tautan resmi Floknet, dan dikelola sendiri lewat panel admin. Stack sama dengan website Floknet.id: Vue.js + TypeScript + Tailwind CSS di `frontend/`, Golang di `backend/`, PostgreSQL yang dijalankan dengan Docker.

### Masalah yang diselesaikan

| Area | Masalah | Dampak |
| --- | --- | --- |
| Akses | Akun media sosial dan kanal kontak tersebar | Pengunjung sulit menemukan akun resmi |
| Bio media sosial | Ruang tautan di bio sangat terbatas | Hanya satu tujuan yang bisa dipromosikan |
| Pengukuran | Klik per kanal tidak tercatat di satu tempat | Tim tidak tahu kanal yang efektif |
| Layanan pihak ketiga | Tampilan, domain, dan data bergantung pada penyedia luar | Identitas merek Floknet kurang kuat |
| Pengelolaan | Promo dan tautan baru perlu diperbarui cepat | Tautan lama tetap beredar |

## Tujuan dan target pengguna

Tujuan utama: pengunjung menemukan kanal resmi Floknet yang dicari dalam satu ketukan.

### Tujuan

1. Menyatukan semua media sosial, kontak, dan tautan penting Floknet dalam satu halaman.
2. Menampilkan identitas merek Floknet yang konsisten di domain sendiri.
3. Mengarahkan pengunjung ke WhatsApp, website, dan formulir konsultasi.
4. Memudahkan tim mengubah tautan tanpa bantuan developer.
5. Mengukur kunjungan dan klik setiap tautan.

### Metrik sukses (3 bulan setelah rilis)

| Metrik | Target |
| --- | --- |
| Skor Lighthouse (Performance, SEO, Accessibility) | ≥ 90 di mobile |
| Waktu muat halaman (LCP) | < 2 detik di 4G |
| Rasio klik (kunjungan yang mengeklik minimal 1 tautan) | ≥ 50% |
| Penempatan tautan portal | Di bio semua akun media sosial Floknet |
| Pembaruan tautan lewat admin | Tayang dalam < 1 menit tanpa developer |

### Target pengguna

| Persona | Kebutuhan | Yang dicari di portal |
| --- | --- | --- |
| Kepala sekolah / yayasan | Memastikan akun resmi dan menghubungi tim | WhatsApp, website, profil perusahaan |
| Operator / guru TIK | Informasi produk dan dukungan | Demo aplikasi, video tutorial, bantuan teknis |
| Pengikut media sosial | Melihat konten dan promo terbaru | Instagram, YouTube, promo aktif |
| Calon karyawan | Mengenal perusahaan | Media sosial, lowongan |
| Admin Floknet (internal) | Mengelola tautan dan melihat hasil | Panel admin sederhana dan statistik |

## Halaman publik dan fitur

Pengunjung hanya melihat satu halaman utama, tanpa login dan tanpa menu.

| Halaman | URL | Isi utama | Prioritas |
| --- | --- | --- | --- |
| Portal | `/` | Profil, ikon media sosial, daftar tombol tautan | P0 |
| Pengalihan | `/go/:slug` | Mencatat klik lalu meneruskan ke tujuan | P0 |
| 404 | `*` | Halaman tidak ditemukan dengan tombol kembali | P0 |

### Susunan halaman utama (urutan section)

1. **Header profil**: logo, nama Floknet, bio satu kalimat, misalnya “Mitra teknologi untuk sekolah digital”.
2. **Baris ikon media sosial**: Instagram, YouTube, Pinterest, dan kanal lain yang ditambahkan admin (TikTok, Facebook, LinkedIn).
3. **Tautan sorotan**: satu tombol menonjol, misalnya “Konsultasi Gratis via WhatsApp”.
4. **Daftar tautan per kelompok**: Hubungi Kami, Layanan dan Produk, Media Sosial, Informasi.
5. **Footer**: website floknet.id, alamat, dan hak cipta.

### Fitur

| Fitur | Keterangan | Prioritas |
| --- | --- | --- |
| Tombol tautan | Ikon atau gambar kecil, judul, keterangan singkat opsional | P0 |
| WhatsApp | Membuka chat dengan pesan pembuka otomatis | P0 |
| Bagikan | Salin tautan atau bagikan lewat menu bawaan HP | P1 |
| Kode QR | Ditampilkan dan bisa diunduh untuk brosur atau banner | P1 |
| Jadwal tautan | Tautan promo tampil dan hilang otomatis | P1 |
| Sematan video | Video YouTube terbaru pilihan admin | P2 |

## Panel admin

Panel di `/admin` membuat seluruh isi portal bisa diubah tanpa developer, hanya untuk pengguna yang login.

| Modul | Kemampuan | Prioritas |
| --- | --- | --- |
| Login | Email + password, sesi JWT, logout | P0 |
| Tautan | Tambah, ubah, hapus, seret untuk mengurutkan, aktif/nonaktif, tandai sorotan, jadwal | P0 |
| Kelompok tautan | Nama dan urutan kelompok | P1 |
| Profil | Logo, nama, bio, ikon media sosial, nomor WhatsApp dan pesan pembuka | P0 |
| Tampilan | Pilihan warna, latar, bentuk tombol, dengan pratinjau langsung di bingkai HP | P1 |
| Statistik | Kunjungan, klik per tautan, rasio klik, sumber kunjungan, rentang 7/30/90 hari, ekspor CSV | P1 |
| Media | Unggah JPG, PNG, WebP; kompres otomatis; maksimal 2 MB | P0 |
| Pengguna | Kelola akun, peran Super Admin dan Editor | P2 |

Peran: **Super Admin** mengelola semua termasuk pengguna. **Editor** hanya mengelola tautan dan melihat statistik.

## Arah desain dan konten

Gaya bersih, terang, dan ramah di layar HP, memakai warna logo Floknet agar selaras dengan website utama.

| Elemen | Ketentuan |
| --- | --- |
| Warna utama | Cyan `#0EA5E9` untuk aksen dan tombol sorotan, biru tua `#0B3B8C` untuk judul |
| Warna netral | Putih dan abu sangat muda untuk latar, `#0F172A` untuk teks |
| Font | Plus Jakarta Sans atau Inter, sentence case |
| Tata letak | Satu kolom di tengah, lebar maksimal sekitar 480 px di desktop |
| Tombol | Lebar penuh, tinggi minimal 48 px, sudut 12 sampai 16 px, bayangan halus |
| Ikon | Lucide untuk ikon umum, SVG resmi untuk logo media sosial |
| Animasi | Ringan saat muncul dan saat disentuh; hormati `prefers-reduced-motion` |
| Mode gelap | Tidak di rilis pertama |

### Pedoman konten

- Seluruh teks Bahasa Indonesia baku tapi hangat.
- Judul tombol diawali kata kerja atau nama kanal, maksimal sekitar 40 karakter.
- Hanya akun resmi Floknet yang ditampilkan, dan setiap tautan diuji sebelum diterbitkan.

## Arsitektur teknis

Struktur dan konvensi mengikuti PRD Website Floknet.id (turunan proyek Buku Tamu Digital), dengan port berbeda agar bisa berjalan bersamaan.

Ketentuan wajib:

- **Database di Docker**: PostgreSQL dijalankan lewat `docker-compose.yml` dengan volume tersendiri agar data tidak hilang saat container dibuat ulang. Tidak perlu memasang PostgreSQL langsung di komputer atau server.
- **Frontend dan backend terpisah**: kode Vue ada di `frontend/` dan kode Golang di `backend/`. Masing-masing punya dependensi dan proses build sendiri, dan hanya berkomunikasi lewat REST API.

| Lapisan | Teknologi |
| --- | --- |
| Frontend | Vue 3 (`<script setup>`), TypeScript, Vite, Pinia, Vue Router, alias `@` ke `src` |
| Styling | Tailwind CSS, token di `tailwind.config.ts` |
| Routing | `createWebHistory` (URL bersih) |
| SEO | Prerender dengan `vite-ssg`, meta tag dengan `@unhead/vue` |
| HTTP client | Wrapper `api<T>()` di `src/api/client.ts`, `ApiError`, token di `sessionStorage` |
| Backend | Go 1.22+ `net/http`, pgx v5, modul `floknet-link-api` |
| Migrasi | `migrations/*.sql` di-embed dengan `go:embed`, idempoten |
| Auth | bcrypt + JWT HS256 12 jam, seed admin dari env `ADMIN_USERNAME`/`ADMIN_PASSWORD` |
| Database | `postgres:16-alpine` di Docker, port host 5435 |
| Gambar | File di volume `uploads/`, database menyimpan path |

### Struktur folder

```text
floknet-link/
├─ docker-compose.yml     PostgreSQL + API Golang
├─ .env.example
├─ package.json           npm run dev/build diteruskan ke frontend/
├─ CLAUDE.md
├─ README.md
├─ frontend/src/
│  ├─ api/client.ts
│  ├─ stores/             auth, profile, links, stats
│  ├─ views/public/       PortalView, NotFoundView
│  ├─ views/admin/        AdminLogin, LinksView, ProfileView, StatsView
│  ├─ components/         ProfileHeader, SocialRow, LinkButton, PhonePreview
│  ├─ layouts/            PublicLayout, AdminLayout
│  └─ types/index.ts      cermin struct Go
└─ backend/
   ├─ cmd/api/main.go
   ├─ internal/db/        pool pgx + migrations/*.sql
   ├─ internal/auth/
   ├─ internal/httpapi/
   └─ Dockerfile
```

### Perintah utama

```powershell
docker compose up -d --build   # db di host :5435, api di :8081
npm run install:frontend       # sekali saja
npm run dev                    # http://localhost:5174, proxy /api ke :8081
npm run build
curl http://localhost:8081/api/v1/health
```

### Alur kerja

1. Pengunjung membuka portal; data terbaru diambil dari `GET /api/v1/public/portal`.
2. Klik tombol membuka `/go/:slug`; backend mencatat klik lalu membalas redirect 302.
3. Admin login di `/admin/login` dan mengelola isi lewat `/api/v1/admin/...`.
4. Produksi: Nginx menyajikan `frontend/dist/` dan meneruskan `/api`, `/go`, `/uploads` ke API.

## Database dan API

Database memakai 7 tabel; semua punya `created_at` dan `updated_at` (TIMESTAMPTZ, `Asia/Jakarta`).

| Tabel | Kolom penting |
| --- | --- |
| `admin_users` | `id`, `username`, `email`, `password_hash`, `role` |
| `profile` | Baris tunggal `id=1`: `name`, `bio`, `logo`, `whatsapp`, `wa_message`, `theme` (JSONB) |
| `socials` | `id`, `platform`, `url`, `sort_order`, `is_published` |
| `link_groups` | `id`, `name`, `sort_order` |
| `links` | `id`, `group_id`, `slug`, `title`, `subtitle`, `url`, `icon`, `image`, `is_featured`, `is_published`, `starts_at`, `ends_at`, `sort_order` |
| `events` | `id`, `type` (view, click), `link_id`, `referrer`, `device`, `visitor_hash`, `created_at` |
| `media` | `id`, `path`, `mime`, `size`, `uploaded_by` |

### Endpoint

Semua berawalan `/api/v1`, kecuali `/go/{slug}`.

| Method | Endpoint | Akses | Fungsi |
| --- | --- | --- | --- |
| GET | `/health` | Publik | Status API dan DB |
| GET | `/public/portal` | Publik | Profil, ikon sosial, kelompok, dan tautan aktif |
| POST | `/public/views` | Publik, rate limit | Catat kunjungan |
| GET | `/go/{slug}` | Publik | Catat klik lalu redirect |
| POST | `/auth/login` | Publik | Balas `{ token, admin }` |
| GET/POST/PUT/DELETE | `/admin/{links,link-groups,socials}` | Bearer JWT | Kelola isi |
| PUT | `/admin/links/order` | Bearer JWT | Simpan urutan |
| GET/PUT | `/admin/profile` | Bearer JWT, Super Admin | Profil dan tampilan |
| POST | `/admin/media` | Bearer JWT | Unggah gambar |
| GET | `/admin/stats`, `/admin/stats/export` | Bearer JWT | Statistik dan CSV |
| GET/POST/PUT/DELETE | `/admin/users` | Bearer JWT, Super Admin | Kelola admin |
| PUT | `/admin/password` | Bearer JWT | Ganti password |

Format error mengikuti proyek sebelumnya: `{"error": "pesan dalam Bahasa Indonesia"}`.

## Kebutuhan non-fungsional

| Area | Kebutuhan |
| --- | --- |
| Performa | LCP < 2 detik di 4G, gambar WebP, bundle admin dipisah dari publik |
| SEO | Title, meta description, Open Graph untuk pratinjau saat dibagikan, schema.org `Organization` |
| Aksesibilitas | Kontras WCAG AA, teks alt, label pada ikon sosial, navigasi keyboard |
| Keamanan | HTTPS wajib, `JWT_SECRET` panjang dan acak, CORS dibatasi ke domain portal, rate limit login, validasi URL (hanya `https`, `mailto`, `tel`), redirect hanya ke tautan yang tersimpan |
| Privasi | IP mentah tidak disimpan; `visitor_hash` diacak ulang harian; pemberitahuan singkat sesuai UU PDP |
| Kompatibilitas | Chrome, Edge, Firefox, Safari; termasuk browser di dalam aplikasi Instagram dan TikTok |
| Backup | `pg_dump` harian dan salinan folder `uploads/` |
| Verifikasi | `go vet ./...`, `go build ./...`, `npm run build` |
| Bahasa | UI, pesan error, komentar, dan README dalam Bahasa Indonesia |

## Tahapan rilis

Tahap 1 dan 2 (sekitar 2 minggu) sudah menghasilkan portal yang bisa dipasang di bio media sosial.

1. **Fondasi dan halaman publik (minggu 1)**: repo, Docker Compose, migrasi, auth, halaman portal, `/go/:slug` dengan pencatatan klik.
2. **Panel admin P0 (minggu 2)**: tautan, profil, media, isi konten nyata, uji di HP, Lighthouse ≥ 90, rilis.
3. **Penyempurnaan P1/P2 (minggu 3)**: statistik dan CSV, kelompok, tampilan, jadwal, bagikan, kode QR, peran Editor, sematan video.

### Di luar lingkup rilis pertama

- Halaman portal untuk banyak perusahaan atau pendaftaran umum.
- Pembayaran atau toko online.
- Mode gelap dan versi Bahasa Inggris.

### Asumsi sementara

| Topik | Asumsi |
| --- | --- |
| Model tampilan | Pola Linktree umum; disesuaikan bila contoh model Floknet tersedia |
| Domain | `link.floknet.id` |
| Daftar akun | URL resmi tiap media sosial diisi tim Floknet lewat admin |
| Server | VPS Floknet yang sama dengan website, Nginx dan Let’s Encrypt |
