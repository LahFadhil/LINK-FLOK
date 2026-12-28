'use client'
import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import TrendChart from '@/frontend/components/admin/TrendChart'
import { api, download } from '@/frontend/lib/api'
import { useAction } from '@/frontend/lib/hooks'
import type { Stats } from '@/shared/types'

export default function StatsPage() {
  const [days, setDays] = useState(7)
  const [stats, setStats] = useState<Stats | null>(null)
  const { error, run } = useAction()

  useEffect(() => {
    let stale = false // abaikan balasan rentang lama
    void run(async () => {
      const data = await api<Stats>(`/admin/stats?days=${days}`)
      if (!stale) setStats(data)
    })
    return () => {
      stale = true
    }
  }, [days, run])

  const t = stats?.totals
  const tiles = t ? [
    { label: 'Kunjungan', value: t.views },
    { label: 'Klik tautan', value: t.clicks },
    { label: 'Pengunjung unik harian', value: t.visitors },
    { label: 'Rasio klik', value: t.visitors ? Math.round((t.clicking_visitors / t.visitors) * 100) + '%' : '–' }
  ] : []

  return (
    <div className="space-y-4">
      {error && <p className="error-box" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {[7, 30, 90].map((d) => <button key={d} type="button" className={days === d ? 'btn-primary btn-sm' : 'btn-outline btn-sm'} aria-pressed={days === d} onClick={() => setDays(d)}>{d} hari</button>)}
        <button type="button" className="btn-outline btn-sm ml-auto" onClick={() => void run(() => download(`/admin/stats/export?days=${days}`, `statistik-link-${days}hari.csv`))}><Download size={15} />Ekspor CSV</button>
      </div>
      {stats && (
        <>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {tiles.map((tile) => <div key={tile.label} className="card p-3"><dt className="text-xs text-ink-muted">{tile.label}</dt><dd className="text-2xl font-extrabold text-navy-900">{tile.value}</dd></div>)}
          </dl>
          <div className="card p-4"><TrendChart data={stats.daily} /></div>
          <div className="grid items-start gap-4 md:grid-cols-2">
            <section className="card p-4">
              <h2 className="mb-2 font-bold">Klik per tautan</h2>
              <table className="w-full text-sm"><tbody>
                {stats.links.map((l) => <tr key={l.id} className="border-t border-surface-line"><td className="py-1.5">{l.title}</td><td className="text-right font-semibold tabular-nums">{l.clicks}</td></tr>)}
              </tbody></table>
            </section>
            <section className="card p-4">
              <h2 className="mb-2 font-bold">Sumber kunjungan</h2>
              {!stats.sources.length ? <p className="text-sm text-ink-muted">Belum ada data.</p> : (
                <table className="w-full text-sm"><tbody>
                  {stats.sources.map((s) => <tr key={s.source} className="border-t border-surface-line"><td className="break-all py-1.5">{s.source}</td><td className="text-right font-semibold tabular-nums">{s.views}</td></tr>)}
                </tbody></table>
              )}
              <p className="mt-2 text-xs text-ink-muted">Tambahkan ?utm_source=instagram pada tautan di bio agar sumbernya tercatat.</p>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
