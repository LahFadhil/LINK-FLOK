const headers = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }
]

export default {
  // Build mandiri untuk image Docker; biarkan Vercel memakai output bawaannya.
  output: process.env.VERCEL ? undefined : 'standalone',
  poweredByHeader: false,
  headers: async () => [{ source: '/:path*', headers }]
}
