'use client'
// Dialog bawaan browser: fokus terkunci di dalamnya dan bisa ditutup dengan Esc.
import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} className="w-[min(32rem,calc(100vw-2rem))] rounded-card p-0 text-ink shadow-lift backdrop:bg-navy-950/50">
      <div className="flex items-center justify-between border-b border-surface-line px-5 py-3">
        <h2 className="font-bold">{title}</h2>
        <button type="button" className="btn-ghost btn-sm" aria-label="Tutup" onClick={onClose}><X size={18} /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}
