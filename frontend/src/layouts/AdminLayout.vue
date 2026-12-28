<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import { BarChart3, ExternalLink, KeyRound, Link, LogOut, Palette, UserCircle, UserCog } from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

useHead({ title: () => `${route.meta.title || 'Admin'} | Admin Link Floknet`, meta: [{ name: 'robots', content: 'noindex' }] })

const menu = computed(() => [
  { to: '/admin', label: 'Tautan', icon: Link },
  { to: '/admin/statistik', label: 'Statistik', icon: BarChart3 },
  ...(auth.isSuperAdmin ? [
    { to: '/admin/profil', label: 'Profil', icon: UserCircle },
    { to: '/admin/tampilan', label: 'Tampilan', icon: Palette },
    { to: '/admin/pengguna', label: 'Pengguna', icon: UserCog }
  ] : []),
  { to: '/admin/akun', label: 'Akun', icon: KeyRound }
])

function logout() {
  auth.logout()
  void router.push('/admin/login')
}
</script>

<template>
  <div class="min-h-screen bg-surface-soft">
    <header class="sticky top-0 z-20 border-b border-surface-line bg-white">
      <div class="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2">
        <p class="font-extrabold text-navy-900">Link Floknet <span class="text-xs font-semibold text-ink-muted">{{ auth.isSuperAdmin ? 'Super Admin' : 'Editor' }}</span></p>
        <div class="flex gap-2">
          <a href="/" target="_blank" class="btn-ghost btn-sm" aria-label="Lihat portal"><ExternalLink :size="15" /><span class="hidden sm:inline">Lihat portal</span></a>
          <button type="button" class="btn-outline btn-sm" @click="logout"><LogOut :size="15" />Keluar</button>
        </div>
      </div>
      <nav class="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2" aria-label="Menu admin">
        <router-link v-for="m in menu" :key="m.to" :to="m.to"
          class="flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold"
          :class="route.path === m.to ? 'border-brand-700 text-brand-700' : 'border-transparent text-ink-muted'">
          <component :is="m.icon" :size="16" />{{ m.label }}
        </router-link>
      </nav>
    </header>
    <main class="mx-auto max-w-5xl p-4 md:py-8">
      <h1 class="mb-4 text-xl font-extrabold">{{ route.meta.title }}</h1>
      <router-view />
    </main>
  </div>
</template>
