import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/api/client'
import type { AdminInfo } from '@/types'

export type UserBody = AdminInfo & { password: string }

export const useUsersStore = defineStore('users', () => {
  const users = ref<AdminInfo[]>([])

  async function load() {
    users.value = await api<AdminInfo[]>('/admin/users')
  }

  async function save(u: UserBody) {
    await api(u.id ? `/admin/users/${u.id}` : '/admin/users', { method: u.id ? 'PUT' : 'POST', body: u })
    await load()
  }

  async function remove(id: number) {
    await api(`/admin/users/${id}`, { method: 'DELETE' })
    await load()
  }

  return { users, load, save, remove }
})
