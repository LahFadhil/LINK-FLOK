import type { Theme } from '@/types'

export const PLATFORMS: Record<string, string> = {
  instagram: 'Instagram', youtube: 'YouTube', pinterest: 'Pinterest', tiktok: 'TikTok',
  facebook: 'Facebook', linkedin: 'LinkedIn', whatsapp: 'WhatsApp', website: 'Website'
}

/** Warna teks yang paling terbaca (kontras WCAG) di atas warna latar. */
export function readableInk(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  // Bandingkan kontras terhadap putih dan terhadap #0F172A.
  return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.0587 ? '#FFFFFF' : '#0F172A'
}

export function themeVars(theme: Theme = {}): Record<string, string> {
  const accent = theme.accent || '#0EA5E9'
  const background = theme.background || '#F8FAFC'
  return {
    '--accent': accent,
    '--accent-ink': readableInk(accent),
    '--title': theme.title || '#0B3B8C',
    '--bg': background,
    '--bg-ink': readableInk(background),
    '--radius': theme.button_shape === 'pill' ? '999px' : theme.button_shape === 'square' ? '4px' : '14px'
  }
}

export function youtubeId(url: string): string {
  return url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/)?.[1] || ''
}

/** Epoch ms -> nilai input datetime-local (zona waktu browser). */
export function toLocalInput(ms: number | null): string {
  if (!ms) return ''
  return new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export const fromLocalInput = (v: string): string | null => (v ? new Date(v).toISOString() : null)
