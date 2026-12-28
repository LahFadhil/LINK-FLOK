import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, download } from '@/api/client'
import type { Stats } from '@/types'

export const useStatsStore = defineStore('stats', () => {
  const stats = ref<Stats | null>(null)
  let latest = 0

  async function load(days: number) {
    const seq = ++latest
    const data = await api<Stats>(`/admin/stats?days=${days}`)
    if (seq === latest) stats.value = data // abaikan balasan rentang lama
  }

  const exportCsv = (days: number) => download(`/admin/stats/export?days=${days}`, `statistik-link-${days}hari.csv`)

  return { stats, load, exportCsv }
})
