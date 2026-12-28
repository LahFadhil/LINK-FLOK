import type { ObjectDirective } from 'vue'
import Sortable from 'sortablejs'

type Handler = (from: number, to: number) => void
type El = HTMLElement & { _sortable?: Sortable; _onSort?: Handler }

/** v-sortable="(dari, ke) => ..." : seret baris lewat elemen [data-handle], juga di layar sentuh. */
export const vSortable: ObjectDirective<El, Handler> = {
  mounted(el, { value }) {
    el._onSort = value
    el._sortable = Sortable.create(el, {
      handle: '[data-handle]',
      animation: 150,
      onEnd({ item, oldIndex, newIndex }) {
        if (oldIndex === undefined || newIndex === undefined || oldIndex === newIndex) return
        // Kembalikan DOM seperti semula; Vue yang menggambar ulang dari data.
        item.remove()
        el.insertBefore(item, el.children[oldIndex] || null)
        el._onSort?.(oldIndex, newIndex)
      }
    })
  },
  updated(el, { value }) {
    el._onSort = value
  },
  unmounted(el) {
    el._sortable?.destroy()
  }
}

export function moved<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}
