// Menjalankan semua migrasi (idempoten) dan membuat Super Admin awal. Dipanggil sebelum build.
import { readdirSync, readFileSync } from 'node:fs'
import bcrypt from 'bcryptjs'
import pg from 'pg'

const { DATABASE_URL, JWT_SECRET = '', ADMIN_PASSWORD = '', ADMIN_USERNAME = 'admin', ADMIN_EMAIL = 'admin@floknet.id', VERCEL } = process.env

const fail = (msg) => {
  console.error(msg)
  process.exit(1)
}

// Database selain di komputer ini dianggap publik: password bawaan tidak boleh dipakai.
const remote = !!DATABASE_URL && !["localhost", "127.0.0.1"].includes(new URL(DATABASE_URL).hostname)

if (VERCEL || remote) {
  if (!DATABASE_URL) fail('DATABASE_URL belum diisi.')
  if (JWT_SECRET.length < 32) fail('JWT_SECRET wajib diisi string acak minimal 32 karakter.')
  if (ADMIN_PASSWORD.length < 10) fail('ADMIN_PASSWORD wajib diisi minimal 10 karakter.')
}

const client = new pg.Client({ connectionString: DATABASE_URL || 'postgres://floknet_link:floknet_link_dev@127.0.0.1:5435/floknet_link' })
await client.connect()
for (const name of readdirSync('backend/database/migrations').sort()) {
  await client.query(readFileSync(`backend/database/migrations/${name}`, 'utf8'))
}
await client.query(
  `INSERT INTO admin_users (username, email, password_hash, role) VALUES ($1, $2, $3, 'super_admin') ON CONFLICT DO NOTHING`,
  [ADMIN_USERNAME, ADMIN_EMAIL, await bcrypt.hash(ADMIN_PASSWORD || 'admin123', 10)]
)
await client.end()
console.log('migrasi & seed selesai')
