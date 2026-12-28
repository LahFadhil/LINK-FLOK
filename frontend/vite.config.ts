import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

// Saat development, /api, /go, dan /uploads diteruskan ke API Golang.
const target = 'http://127.0.0.1:8081'
const proxy = { '/api': target, '/go': target, '/uploads': target }

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5174, strictPort: true, proxy },
  preview: { port: 4174, strictPort: true, proxy },
  // Hanya halaman portal yang diprerender; admin dirender di browser.
  ssgOptions: { includedRoutes: () => ['/'] }
})
