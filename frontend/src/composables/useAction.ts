import { ref } from 'vue'
import { errorMessage } from '@/api/client'

/** Menjalankan aksi async sambil mencatat status sibuk, pesan error, dan pesan berhasil. */
export function useAction() {
  const busy = ref(false)
  const error = ref('')
  const notice = ref('')

  async function run(fn: () => Promise<unknown>, success = ''): Promise<boolean> {
    busy.value = true
    error.value = ''
    notice.value = ''
    try {
      await fn()
      notice.value = success
      return true
    } catch (e) {
      error.value = errorMessage(e)
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, error, notice, run }
}
