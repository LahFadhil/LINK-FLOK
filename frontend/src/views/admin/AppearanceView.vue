<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PhonePreview from '@/components/PhonePreview.vue'
import { useAction } from '@/composables/useAction'
import { useLinksStore } from '@/stores/links'
import { useProfileStore } from '@/stores/profile'
import type { Portal, Theme } from '@/types'

const profileStore = useProfileStore()
const linksStore = useLinksStore()
const { busy, error, notice, run } = useAction()

const defaults: Required<Theme> = { accent: '#0EA5E9', title: '#0B3B8C', background: '#F8FAFC', button_shape: 'rounded' }
const theme = ref<Required<Theme>>({ ...defaults })
const ready = ref(false)

onMounted(async () => {
  ready.value = await run(() => Promise.all([profileStore.load(), linksStore.load()]))
  Object.assign(theme.value, profileStore.profile?.theme)
})

// Pratinjau memakai tautan yang sedang tayang dan warna yang belum disimpan.
const preview = computed<Portal>(() => {
  const now = Date.now()
  return {
    profile: { ...profileStore.profile!, theme: theme.value },
    socials: profileStore.socials.filter((s) => s.is_published),
    groups: linksStore.groups,
    links: linksStore.links.filter((l) => l.is_published && (!l.starts_at || l.starts_at <= now) && (!l.ends_at || l.ends_at > now))
  }
})

const save = () => run(() => profileStore.save({ ...profileStore.profile!, theme: theme.value }), 'Tampilan disimpan.')

const colors = [['accent', 'Warna aksen dan tombol sorotan'], ['title', 'Warna judul'], ['background', 'Warna latar']] as const
</script>

<template>
  <div class="grid items-start gap-6 md:grid-cols-[1fr_340px]">
    <form class="card space-y-4 p-4" @submit.prevent="save">
      <p v-if="error" class="error-box" role="alert">{{ error }}</p>
      <p v-if="notice" class="ok-box" role="status">{{ notice }}</p>
      <label v-for="[key, label] in colors" :key="key" class="flex items-center justify-between gap-3">
        <span class="text-sm font-semibold">{{ label }}</span>
        <input v-model="theme[key]" type="color" class="h-10 w-16 cursor-pointer rounded border border-surface-line" />
      </label>
      <label class="block"><span class="field-label">Bentuk tombol</span>
        <select v-model="theme.button_shape" class="field">
          <option value="rounded">Sudut membulat</option>
          <option value="pill">Kapsul</option>
          <option value="square">Kotak</option>
        </select>
      </label>
      <div class="flex gap-2">
        <button class="btn-primary" :disabled="busy || !ready">Simpan tampilan</button>
        <button type="button" class="btn-outline" @click="theme = { ...defaults }">Warna bawaan</button>
      </div>
    </form>
    <PhonePreview v-if="ready" :portal="preview" />
  </div>
</template>
