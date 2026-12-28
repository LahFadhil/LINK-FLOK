import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/api/client'
import type { Profile, Social } from '@/types'

export const useProfileStore = defineStore('profile', () => {
  const profile = ref<Profile | null>(null)
  const socials = ref<Social[]>([])

  async function load() {
    ;[profile.value, socials.value] = await Promise.all([api<Profile>('/admin/profile'), api<Social[]>('/admin/socials')])
  }

  async function loadSocials() {
    socials.value = await api<Social[]>('/admin/socials')
  }

  async function save(body: Profile) {
    profile.value = await api<Profile>('/admin/profile', { method: 'PUT', body })
  }

  async function saveSocial(s: Social) {
    await api(s.id ? `/admin/socials/${s.id}` : '/admin/socials', { method: s.id ? 'PUT' : 'POST', body: s })
    await loadSocials()
  }

  async function removeSocial(id: number) {
    await api(`/admin/socials/${id}`, { method: 'DELETE' })
    await loadSocials()
  }

  async function orderSocials(ids: number[]) {
    try {
      await api('/admin/socials/order', { method: 'PUT', body: { ids } })
    } finally {
      await loadSocials()
    }
  }

  return { profile, socials, load, save, saveSocial, removeSocial, orderSocials }
})
