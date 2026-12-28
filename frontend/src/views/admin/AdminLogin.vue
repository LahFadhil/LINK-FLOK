<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useAction } from '@/composables/useAction'
import { useAuthStore } from '@/stores/auth'

useHead({ title: 'Masuk | Admin Link Floknet', meta: [{ name: 'robots', content: 'noindex' }] })

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const username = ref('')
const password = ref('')
const { busy, error, run } = useAction()

function submit() {
  void run(async () => {
    if (!(await auth.login(username.value, password.value))) throw new Error('Email atau password salah.')
    // Hanya terima tujuan di dalam panel admin.
    const to = String(route.query.redirect || '')
    await router.push(to.startsWith('/admin') ? to : '/admin')
  })
}
</script>

<template>
  <main class="flex min-h-screen items-center justify-center bg-surface-soft p-4">
    <form class="card w-full max-w-sm space-y-4 p-6" @submit.prevent="submit">
      <div class="text-center">
        <img src="/logo.png" alt="Logo Floknet" width="200" height="65" class="mx-auto" />
        <h1 class="mt-3 text-lg font-extrabold">Masuk admin</h1>
      </div>
      <p v-if="error" class="error-box" role="alert">{{ error }}</p>
      <label class="block"><span class="field-label">Email atau username</span>
        <input v-model="username" class="field" required autocomplete="username" autocapitalize="off" />
      </label>
      <label class="block"><span class="field-label">Password</span>
        <input v-model="password" type="password" class="field" required autocomplete="current-password" />
      </label>
      <button class="btn-primary w-full" :disabled="busy">{{ busy ? 'Memproses…' : 'Masuk' }}</button>
    </form>
  </main>
</template>
