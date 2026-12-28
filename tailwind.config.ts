import type { Config } from 'tailwindcss'

// Token desain Floknet: warna logo (cyan + biru tua), netral terang, sudut membulat 12–16 px.
export default {
  content: ['./app/**/*.tsx', './components/**/*.tsx'],
  theme: {
    container: { center: true, padding: { DEFAULT: '1.25rem', lg: '2rem' }, screens: { '2xl': '1240px' } },
    extend: {
      colors: {
        brand: {
          50: '#ECFAFF',
          100: '#D4F2FE',
          200: '#A8E4FC',
          300: '#6FD1F8',
          400: '#33BAF1',
          500: '#0EA5E9',
          600: '#0386C7',
          700: '#056BA1',
          DEFAULT: '#0EA5E9'
        },
        navy: {
          50: '#EEF3FC',
          100: '#D9E4F8',
          200: '#B3C8F0',
          600: '#1550B8',
          700: '#0F44A0',
          800: '#0B3B8C',
          900: '#082C6A',
          950: '#051C45',
          DEFAULT: '#0B3B8C'
        },
        ink: { DEFAULT: '#0F172A', soft: '#334155', muted: '#64748B' },
        surface: { DEFAULT: '#FFFFFF', soft: '#F8FAFC', muted: '#F1F5F9', line: '#E2E8F0' }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', 'Plus Jakarta Sans', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      borderRadius: { card: '16px', btn: '12px' },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,.04), 0 4px 16px rgba(15,23,42,.06)',
        lift: '0 2px 4px rgba(15,23,42,.04), 0 16px 40px rgba(11,59,140,.12)'
      },
      maxWidth: { prose: '70ch' }
    }
  },
  plugins: []
} satisfies Config
