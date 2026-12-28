import { useCallback, useRef, useState } from 'react'
import Sortable from 'sortablejs'

/** Menjalankan aksi async sambil mencatat status sibuk, pesan error, dan pesan berhasil. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const run = useCallback(async (fn: () => Promise<unknown>, success = ''): Promise<boolean> => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await fn()
      setNotice(success)
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Terjadi kesalahan. Coba lagi.')
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  return { busy, error, notice, run, setError }
}

/** ref untuk daftar yang barisnya bisa diseret lewat elemen [data-handle], juga di layar sentuh. */
export function useSortable<T extends HTMLElement>(onSort: (from: number, to: number) => void) {
  const handler = useRef(onSort)
  handler.current = onSort
  return useCallback((el: T | null) => {
    if (!el) return
    const sortable = Sortable.create(el, {
      handle: '[data-handle]',
      animation: 150,
      onEnd({ item, oldIndex, newIndex }) {
        if (oldIndex === undefined || newIndex === undefined || oldIndex === newIndex) return
        // Kembalikan DOM seperti semula; React yang menggambar ulang dari data.
        item.remove()
        el.insertBefore(item, el.children[oldIndex] || null)
        handler.current(oldIndex, newIndex)
      }
    })
    return () => sortable.destroy()
  }, [])
}

export function moved<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}
