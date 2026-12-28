import { ViteSSG } from 'vite-ssg'
import { createPinia } from 'pinia'
import App from './App.vue'
import { routes } from './router'
import { useAuthStore } from './stores/auth'
import './assets/main.css'

export const createApp = ViteSSG(App, { routes }, ({ app, router, isClient }) => {
  const pinia = createPinia()
  app.use(pinia)
  if (!isClient) return
  router.beforeEach((to) => {
    if (!to.meta.requiresAuth) return true
    const auth = useAuthStore(pinia)
    if (!auth.loggedIn) return { path: '/admin/login', query: { redirect: to.fullPath } }
    if (to.meta.superAdmin && !auth.isSuperAdmin) return '/admin'
    return true
  })
})
