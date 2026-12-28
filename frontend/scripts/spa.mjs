// Membuat dist/spa.html: kerangka tanpa isi prerender untuk URL selain "/" (admin dan 404),
// agar halaman portal tidak sempat tampil di sana.
import { readFileSync, writeFileSync } from 'node:fs'

const html = readFileSync('dist/index.html', 'utf8')
const start = html.indexOf('<div id="app"')
const end = html.lastIndexOf('</body>')
if (start < 0 || end < 0) throw new Error('index.html tidak dikenali')
// Skrip setelah #app (mis. state vite-ssg) dipertahankan.
const after = html.slice(start, end)
const scripts = (after.match(/<script[\s\S]*?<\/script>/g) || []).join('')
writeFileSync('dist/spa.html', html.slice(0, start) + '<div id="app"></div>' + scripts + html.slice(end))
