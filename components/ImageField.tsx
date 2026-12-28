'use client'
import type { ChangeEvent } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { api } from '@/lib/client/api'
import { useAction } from '@/lib/client/hooks'

export default function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const { busy, error, run } = useAction()

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    void run(async () => {
      if (file.size > 2 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 2 MB.')
      const body = new FormData()
      body.append('file', file)
      onChange((await api<{ path: string }>('/admin/media', { method: 'POST', body })).path)
    })
  }

  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="flex items-center gap-3">
        {value && <img src={value} alt="" className="h-16 w-24 rounded-btn border border-surface-line object-contain" />}
        <label className="btn-outline btn-sm cursor-pointer focus-within:ring-2 focus-within:ring-navy-800">
          <ImagePlus size={15} />{busy ? 'Mengunggah…' : value ? 'Ganti' : 'Unggah gambar'}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={upload} />
        </label>
        {value && <button type="button" className="btn-ghost btn-sm !text-red-700" aria-label={`Hapus ${label}`} onClick={() => onChange('')}><Trash2 size={15} /></button>}
      </div>
      <p className="mt-1 text-xs text-ink-muted">JPG, PNG, atau WebP, maksimal 2 MB.</p>
      {error && <p className="mt-1 text-xs font-medium text-red-700" role="alert">{error}</p>}
    </div>
  )
}
