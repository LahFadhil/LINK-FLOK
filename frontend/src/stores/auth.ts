import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ApiError, api, getStoredAdmin, getToken, setStoredAdmin, setToken } from '@/api/client'
import type { AdminInfo } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(getToken())
  const admin = ref<AdminInfo | null>(getStoredAdmin<AdminInfo>())

  window.addEventListener('fl-auth-expired', () => {
    token.value = ''
    admin.value = null
  })

  const loggedIn = computed(() => !!token.value)
  const isSuperAdmin = computed(() => admin.value?.role === 'super_admin')

  /** Login ke API; `false` bila email/password salah. Error lain dilempar. */
  async function login(username: string, password: string): Promise<boolean> {
    try {
      const r = await api<{ token: string; admin: AdminInfo }>('/auth/login', { method: 'POST', body: { username, password } })
      token.value = r.token
      admin.value = r.admin
      setToken(r.token)
      setStoredAdmin(r.admin)
      return true
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return false
      throw e
    }
  }

  function logout() {
    token.value = ''
    admin.value = null
    setToken('')
    setStoredAdmin(null)
  }

  async function changePassword(oldPassword: string, newPassword: string) {
    await api('/admin/password', { method: 'PUT', body: { old_password: oldPassword, new_password: newPassword } })
  }

  return { token, admin, loggedIn, isSuperAdmin, login, logout, changePassword }
})
