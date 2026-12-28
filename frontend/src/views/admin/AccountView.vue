<script setup lang="ts">
import { ref } from 'vue'
import { useAction } from '@/composables/useAction'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const { busy, error, notice, run } = useAction()
const oldPassword = ref('')
const newPassword = ref('')

async function save() {
  if (await run(() => auth.changePassword(oldPassword.value, newPassword.value), 'Password diganti.')) {
    oldPassword.value = newPassword.value = ''
  }
}
</script>

<template>
  <form class="card max-w-md space-y-4 p-4" @submit.prevent="save">
    <p class="text-sm">{{ auth.admin?.username }} · {{ auth.admin?.email }}</p>
    <p v-if="error" class="error-box" role="alert">{{ error }}</p>
    <p v-if="notice" class="ok-box" role="status">{{ notice }}</p>
    <label class="block"><span class="field-label">Password lama</span><input v-model="oldPassword" type="password" class="field" required autocomplete="current-password" /></label>
    <label class="block"><span class="field-label">Password baru</span><input v-model="newPassword" type="password" class="field" required minlength="8" maxlength="72" autocomplete="new-password" /></label>
    <button class="btn-primary" :disabled="busy">Ganti password</button>
  </form>
</template>
