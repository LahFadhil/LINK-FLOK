'use client'
// Grafik garis harian: dua seri pada satu sumbu, dengan penunjuk dan tabel.
import { useState, type PointerEvent } from 'react'
import type { Stats } from '@/shared/types'

const SERIES = [
  { key: 'views', label: 'Kunjungan', color: '#0284C7' },
  { key: 'clicks', label: 'Klik', color: '#EB6834' }
] as const
const W = 640, H = 220, L = 36, R = 8, T = 10, B = 24
const label = (date: string) => new Date(date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })

export default function TrendChart({ data }: { data: Stats['daily'] }) {
  const [hover, setHover] = useState<number | null>(null)
  // Skala dibulatkan ke kelipatan 4 agar label sumbu selalu bilangan bulat.
  const max = Math.max(1, Math.ceil(Math.max(0, ...data.flatMap((d) => [d.views, d.clicks])) / 4)) * 4
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, data.length - 1)
  const y = (v: number) => T + (1 - v / max) * (H - T - B)
  const point = hover === null ? undefined : data[hover]

  function move(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W
    setHover(Math.min(data.length - 1, Math.max(0, Math.round(((px - L) / (W - L - R)) * (data.length - 1)))))
  }

  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap gap-4 text-xs text-ink-soft">
        {SERIES.map((s) => <span key={s.key} className="flex items-center gap-1.5"><i className="h-0.5 w-4" style={{ background: s.color }} />{s.label}</span>)}
        {point && <span className="ml-auto font-semibold" role="status">{label(point.date)}: {point.views} kunjungan, {point.clicks} klik</span>}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" aria-label="Grafik kunjungan dan klik per hari" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)}>
        {[0, 1, 2, 3, 4].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y((max * t) / 4)} y2={y((max * t) / 4)} stroke="#E2E8F0" />
            <text x={L - 6} y={y((max * t) / 4) + 4} textAnchor="end" fontSize="11" fill="#64748B">{(max * t) / 4}</text>
          </g>
        ))}
        {point && <line x1={x(hover!)} x2={x(hover!)} y1={T} y2={H - B} stroke="#64748B" strokeDasharray="3 3" />}
        {SERIES.map((s) => <polyline key={s.key} points={data.map((d, i) => `${x(i)},${y(d[s.key])}`).join(' ')} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" />)}
        {point && SERIES.map((s) => <circle key={s.key} cx={x(hover!)} cy={y(point[s.key])} r="4" fill={s.color} stroke="#fff" strokeWidth="2" />)}
        {data.length > 0 && (
          <>
            <text x={L} y={H - 6} fontSize="11" fill="#64748B">{label(data[0].date)}</text>
            <text x={W - R} y={H - 6} fontSize="11" textAnchor="end" fill="#64748B">{label(data[data.length - 1].date)}</text>
          </>
        )}
      </svg>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer font-semibold text-brand-700">Lihat sebagai tabel</summary>
        <table className="mt-2 w-full text-left">
          <thead><tr><th>Tanggal</th><th className="text-right">Kunjungan</th><th className="text-right">Klik</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.date} className="border-t border-surface-line"><td>{label(d.date)}</td><td className="text-right tabular-nums">{d.views}</td><td className="text-right tabular-nums">{d.clicks}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}
