import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, errorMessage } from '@/api/client'
import type { Portal } from '@/types'

// Isi awal dipakai saat prerender, sebelum data terbaru datang dari API.
const initial = (): Portal => ({
  profile: { name: 'Floknet', bio: 'Mitra teknologi untuk sekolah digital', logo: '/logo.png', whatsapp: '', video_url: '', theme: {} },
  socials: [],
  groups: [],
  links: []
})

export const usePortalStore = defineStore('portal', () => {
  const portal = ref<Portal>(initial())
  const loading = ref(true)
  const error = ref('')

  async function load() {
    error.value = ''
    try {
      portal.value = await api<Portal>('/public/portal')
    } catch (e) {
      error.value = errorMessage(e)
    } finally {
      loading.value = false
    }
  }

  function recordView() {
    const source = new URLSearchParams(location.search).get('utm_source') || ''
    api('/public/views', { method: 'POST', body: { referrer: document.referrer, source } }).catch(() => {})
  }

  return { portal, loading, error, load, recordView }
})
