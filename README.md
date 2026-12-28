# Link Portal Floknet.id

Halaman tautan resmi Floknet (gaya Linktree) dengan panel admin. **Next.js** (React + TypeScript), Tailwind, dan PostgreSQL. Tampilan dan API berada dalam satu proyek sehingga bisa dipasang di Vercel.

Versi sebelumnya (Vue + Go) tersimpan di branch git `vue-go`.

## Menjalankan di komputer

Nyalakan Docker Desktop, lalu:

```powershell
docker compose up -d     # database di :5435 (terpisah dari website floknet-web)
npm install              # sekali saja
npm run db:migrate       # buat tabel dan akun admin
npm run dev              # http://localhost:5174
```

Panel admin: <http://localhost:5174/admin>, masuk dengan `admin` / `admin123`. Segera ganti di menu Akun.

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

```powershell
npm test
npm run build   # butuh database menyala
```
