<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Pencil, Plus, Trash2 } from '@lucide/vue'
import ModalBox from '@/components/ModalBox.vue'
import { useAction } from '@/composables/useAction'
import { useAuthStore } from '@/stores/auth'
import { useUsersStore, type UserBody } from '@/stores/users'
import type { AdminInfo } from '@/types'

const store = useUsersStore()
const auth = useAuthStore()
const { error, run } = useAction()
const form = useAction()
const draft = ref<UserBody | null>(null)
onMounted(() => run(store.load))

function edit(u?: AdminInfo) {
  form.error.value = ''
  draft.value = u ? { ...u, password: '' } : { id: 0, username: '', email: '', role: 'editor', password: '' }
}

async function save() {
  if (await form.run(() => store.save(draft.value!))) draft.value = null
}

function remove(u: AdminInfo) {
  if (confirm(`Hapus akun "${u.username}"?`)) void run(() => store.remove(u.id))
}
</script>

<template>
  <div class="space-y-4">
    <p v-if="error" class="error-box" role="alert">{{ error }}</p>
    <button type="button" class="btn-primary" @click="edit()"><Plus :size="16" />Tambah pengguna</button>
    <ul class="space-y-2">
      <li v-for="u in store.users" :key="u.id" class="card flex items-center gap-3 p-3">
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold">{{ u.username }}</p>
          <p class="truncate text-xs text-ink-muted">{{ u.email }} · {{ u.role === 'super_admin' ? 'Super Admin' : 'Editor' }}</p>
        </div>
        <button type="button" class="btn-ghost btn-sm" :aria-label="`Ubah ${u.username}`" @click="edit(u)"><Pencil :size="16" /></button>
        <button v-if="u.id !== auth.admin?.id" type="button" class="btn-ghost btn-sm !text-red-700" :aria-label="`Hapus ${u.username}`" @click="remove(u)"><Trash2 :size="16" /></button>
      </li>
    </ul>

    <ModalBox v-if="draft" :title="draft.id ? 'Ubah pengguna' : 'Tambah pengguna'" @close="draft = null">
      <form class="space-y-3" @submit.prevent="save">
        <p v-if="form.error.value" class="error-box" role="alert">{{ form.error.value }}</p>
        <label class="block"><span class="field-label">Username</span><input v-model="draft.username" class="field" required minlength="3" autocomplete="off" /></label>
        <label class="block"><span class="field-label">Email</span><input v-model="draft.email" type="email" class="field" required autocomplete="off" /></label>
        <label class="block"><span class="field-label">Peran</span>
          <select v-model="draft.role" class="field">
            <option value="editor">Editor (tautan dan statistik)</option>
            <option value="super_admin">Super Admin (semua)</option>
          </select>
        </label>
        <label class="block"><span class="field-label">{{ draft.id ? 'Password baru (kosongkan bila tetap)' : 'Password' }}</span>
          <input v-model="draft.password" type="password" class="field" :required="!draft.id" minlength="8" maxlength="72" autocomplete="new-password" />
        </label>
        <button class="btn-primary w-full" :disabled="form.busy.value">Simpan</button>
      </form>
    </ModalBox>
  </div>
</template>
