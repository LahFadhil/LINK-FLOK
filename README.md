# Link Portal Floknet.id

Halaman tautan resmi Floknet (gaya Linktree) dengan panel admin. **Next.js** (React + TypeScript), Tailwind, dan PostgreSQL. Tampilan dan API berada dalam satu proyek sehingga bisa dipasang di Vercel.

Versi sebelumnya (Vue + Go) tersimpan di branch git `vue-go`.

## Deploy dengan Docker (produksi)

Project Docker `floknet-link` menjalankan `web` (Next.js) dan `db` (PostgreSQL 16) secara terpisah dari project lain. Volume `pgdata` menyimpan database dan gambar di dalam tabel `media`, sehingga data tetap ada saat container dibuat ulang.

1. Siapkan `.env` (jangan timpa `.env` yang sudah berisi data produksi):

   ```bash
   cp .env.example .env
   openssl rand -hex 32   # isi hasilnya ke JWT_SECRET
   openssl rand -hex 24   # isi hasilnya ke POSTGRES_PASSWORD, lalu samakan di DATABASE_URL
   ```

   Isi `ADMIN_PASSWORD` minimal 10 karakter dan biarkan tetap terisi (dipakai saat akun admin pertama dibuat serta divalidasi saat migrasi). Set `SITE_URL` sesuai alamat publik, misalnya `https://link.floknet.id`. Gunakan password database berupa hex/alphanumeric agar tidak perlu URL-encoding di `DATABASE_URL`.

2. Build dan jalankan semua service:

   ```bash
   docker compose up -d --build
   docker compose ps
   curl http://127.0.0.1:5174/api/v1/health
   ```

   Web hanya listen di `127.0.0.1:5174` dan database di `127.0.0.1:5435`. Arahkan reverse proxy Nginx/Caddy ke `http://127.0.0.1:5174`; contoh server block Nginx:

   ```nginx
   server {
       listen 8082;
       server_name _;
       client_max_body_size 10M;

       location / {
           proxy_pass http://127.0.0.1:5174;
           proxy_set_header Host $http_host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

3. Migrasi dijalankan otomatis saat image di-build dan setiap container web start. Setelah container sehat, buka `/admin` dan segera ganti password melalui menu Akun. `ADMIN_PASSWORD` di `.env` tidak menimpa password akun yang sudah ada.

### Operasional Docker

```bash
docker compose logs -f web                 # log aplikasi
docker compose ps                          # status dan healthcheck
docker compose up -d --build               # deploy ulang setelah kode/.env diperbarui
docker compose restart web                 # restart aplikasi saja
docker compose down                        # stop container (data pgdata tetap tersimpan)
```

Backup database dari container PostgreSQL (jalankan dari folder project):

```bash
mkdir -p backup
docker compose exec -T db pg_dump -U floknet_link -d floknet_link --no-owner --no-privileges > "backup/floknet_link-$(date +%Y%m%d-%H%M%S).sql"
```

Untuk me-restore ke database Docker yang masih kosong: `cat backup/nama-file.sql | docker compose exec -T db psql -U floknet_link -d floknet_link -v ON_ERROR_STOP=1`.

## Menjalankan untuk pengembangan lokal

Hanya database yang perlu dijalankan lewat Docker supaya port `5174` di komputer dipakai `next dev`:

```bash
docker compose up -d db  # database di 127.0.0.1:5435 (terpisah dari floknet-web)
cp .env.example .env     # lewati jika .env sudah ada
npm install              # sekali saja
npm run db:migrate       # buat tabel dan akun admin
npm run dev              # http://localhost:5174
```

Panel admin: <http://localhost:5174/admin>. Jika memakai `.env.example` apa adanya untuk pengembangan lokal, masuk dengan `admin` / `ganti-password-admin`. Segera ganti di menu Akun.

## Struktur folder

```
app/        halaman dan rute Next.js (hanya pintu masuk)
frontend/   yang berjalan di browser dan tampilan
  components/admin    komponen panel admin
  components/portal   komponen halaman publik
  components/ui       komponen umum
  lib                 pemanggil API, hooks, ikon, tema
backend/    yang berjalan di server
  router.ts           daftar rute API dan hak akses
  services            konten, unggah, publik, statistik, pengguna
  core                koneksi database, sesi, validasi
  database            migrasi SQL dan skripnya
shared/     tipe data yang dipakai keduanya
```

## Memasang di Vercel

1. **GitHub**: buat repo **privat** kosong, lalu `git remote add origin <alamat repo>` dan `git push -u origin main`.
2. **Neon** (<https://neon.com>): buat project region Singapore, salin *connection string* yang **pooled** (ada `-pooler`).
3. **Vercel** (<https://vercel.com>): Add New > Project, pilih repo. Sebelum Deploy, isi Environment Variables:

   | Nama | Isi |
   | --- | --- |
   | `DATABASE_URL` | connection string dari Neon |
   | `JWT_SECRET` | teks acak minimal 32 karakter |
   | `ADMIN_PASSWORD` | minimal 10 karakter |

4. Klik Deploy. Migrasi database berjalan otomatis saat build.

Database online mulai dari contoh awal; data di komputer tidak ikut pindah. Paket Hobby Vercel ditujukan untuk pemakaian non-komersial; untuk situs perusahaan Vercel meminta paket Pro.

`ADMIN_PASSWORD` hanya dipakai saat akun pertama dibuat. Setelah itu ganti lewat menu Akun.

## Setelah online

1. **Profil**: periksa nomor WhatsApp dan pesan pembuka.
2. **Ikon media sosial** (menu Profil) dan **Tautan**: isi URL resmi lalu aktifkan.
3. Pasang di bio: `https://<alamat>/?utm_source=instagram` (ganti sesuai kanal) agar sumbernya tercatat.

## Peran

- **Super Admin**: semua, termasuk profil, tampilan, dan pengguna.
- **Editor**: tautan, kelompok, unggah gambar, statistik.

## Verifikasi

```bash
npm test
docker compose config --quiet
docker compose build web
```

`npm run build` juga tetap menjalankan migrasi database terlebih dahulu sesuai konfigurasi proyek.
