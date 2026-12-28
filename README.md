# Link Portal Floknet.id

Halaman tautan resmi Floknet (gaya Linktree) dengan panel admin. Vue 3 + TypeScript + Tailwind (`frontend/`), API Go (`backend/`), PostgreSQL di Docker.

Berdiri sendiri: project Docker `floknet-link` tidak berbagi database, volume, atau jaringan dengan website Floknet.id.

## Menjalankan

Nyalakan Docker Desktop, lalu:

```powershell
docker compose up -d --build   # database :5435, API :8081
npm run install:frontend       # sekali saja
npm run dev                    # http://localhost:5174
```

Panel admin: <http://localhost:5174/admin>, masuk dengan `admin` / `admin123`. **Segera ganti password** di menu Akun.

## Yang perlu diisi sebelum dipakai

1. **Profil** (menu Profil): periksa nomor WhatsApp dan pesan pembukanya.
2. **Ikon media sosial** (menu Profil): isi URL resmi, centang Aktif, Simpan. Awalnya semua nonaktif.
3. **Tautan** (menu Tautan): isi URL Instagram/YouTube lalu aktifkan, dan uji setiap tautan.

Untuk mengetahui sumber kunjungan, pasang di bio: `https://link.floknet.id/?utm_source=instagram` (ganti sesuai kanal).

## Peran

- **Super Admin**: semua, termasuk profil, tampilan, dan pengguna.
- **Editor**: tautan, kelompok, unggah gambar, statistik.

## Produksi (VPS)

1. Salin `.env.example` menjadi `.env`; ganti `JWT_SECRET`, `POSTGRES_PASSWORD`, `ADMIN_PASSWORD` **sebelum** menjalankan pertama kali, dan isi `CORS_ORIGINS=https://link.floknet.id`.
2. `docker compose up -d --build`
3. `npm run install:frontend && npm run build`, salin `frontend/dist/` ke `/var/www/floknet-link`.
4. Pasang `deploy/nginx.conf` dan sertifikat Let's Encrypt.
5. Jadwalkan `scripts/backup.sh` harian (cron).

## Verifikasi

```powershell
cd backend; go vet ./...; go build ./...; go test ./...
cd ..; npm run build
curl.exe http://localhost:8081/api/v1/health
```

## Hosting gratis (Netlify + Render + Neon)

Netlify menyajikan tampilan, Render menjalankan API Go, Neon menyimpan database. Kode diambil dari repo GitHub **privat**.

1. **Neon** (<https://neon.com>): buat project region Singapore, salin *connection string* yang **tanpa** `-pooler` (direct connection).
2. **Render** (<https://render.com>): New > Blueprint, pilih repo ini (`render.yaml`). Isi `DATABASE_URL` dengan connection string Neon dan `ADMIN_PASSWORD` minimal 10 karakter. Catat alamat `https://....onrender.com`.
3. Ganti alamat Render (dan alamat Netlify yang diinginkan) di `netlify.toml`, commit, push.
4. **Netlify** (<https://netlify.com>): Add new project > Import from Git, pilih repo ini. Pengaturan build sudah dibaca dari `netlify.toml`.
5. **cron-job.org**: panggil `https://....onrender.com/ping` tiap 10 menit agar server tidak tidur.

Batasan paket gratis (cek halaman harga masing-masing karena bisa berubah): server Render tidur bila sepi dan tidak disarankan untuk produksi; Netlify menjeda situs bila kredit bulanan habis; Neon dibatasi penyimpanan dan jam komputasi. Database online mulai dari contoh awal; data lokal tidak ikut pindah.

Mengganti `ADMIN_PASSWORD` di Render setelah akun dibuat tidak mengubah password; gunakan menu Akun.
