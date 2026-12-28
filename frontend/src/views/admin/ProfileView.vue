<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { GripVertical, Plus, Trash2 } from '@lucide/vue'
import ImageField from '@/components/admin/ImageField.vue'
import { moved, vSortable } from '@/composables/sortable'
import { useAction } from '@/composables/useAction'
import { useProfileStore } from '@/stores/profile'
import type { Profile, Social } from '@/types'
import { PLATFORMS } from '@/utils/portal'

const store = useProfileStore()
const { busy, error, notice, run } = useAction()
const draft = ref<Profile | null>(null)
const rows = ref<Social[]>([])

const copyRows = () => (rows.value = store.socials.map((s) => ({ ...s })))

onMounted(async () => {
  if (await run(store.load)) {
    draft.value = { ...store.profile! }
    copyRows()
  }
})

const save = () => run(async () => {
  await store.save(draft.value!)
  draft.value = { ...store.profile! }
}, 'Profil disimpan.')

// Hanya baris yang bersangkutan yang disegarkan agar isian lain tidak hilang.
function saveSocial(row: Social, i: number) {
  void run(async () => {
    const before = new Set(store.socials.map((s) => s.id))
    await store.saveSocial(row)
    const fresh = store.socials.find((s) => (row.id ? s.id === row.id : !before.has(s.id)))
    if (fresh) rows.value[i] = { ...fresh }
  }, 'Ikon disimpan.')
}

function removeSocial(row: Social, i: number) {
  if (!row.id) return void rows.value.splice(i, 1)
  if (confirm(`Hapus ikon ${PLATFORMS[row.platform]}?`)) {
    void run(async () => {
      await store.removeSocial(row.id)
      rows.value.splice(i, 1)
    })
  }
}

function reorder(from: number, to: number) {
  rows.value = moved(rows.value, from, to)
  void run(() => store.orderSocials(rows.value.filter((r) => r.id).map((r) => r.id)))
}
</script>

<template>
  <div class="space-y-6">
    <p v-if="error" class="error-box" role="alert">{{ error }}</p>
    <p v-if="notice" class="ok-box" role="status">{{ notice }}</p>

    <form v-if="draft" class="card space-y-4 p-4" @submit.prevent="save">
      <ImageField v-model="draft.logo" label="Logo" />
      <label class="block"><span class="field-label">Nama</span><input v-model="draft.name" class="field" required maxlength="60" /></label>
      <label class="block"><span class="field-label">Bio satu kalimat</span><input v-model="draft.bio" class="field" maxlength="160" /></label>
      <label class="block"><span class="field-label">Nomor WhatsApp</span><input v-model="draft.whatsapp" class="field" inputmode="tel" placeholder="62812..." /></label>
      <label class="block"><span class="field-label">Pesan pembuka WhatsApp</span><textarea v-model="draft.wa_message" class="field" rows="2" maxlength="300" /></label>
      <label class="block"><span class="field-label">Video YouTube pilihan (opsional)</span><input v-model="draft.video_url" class="field" placeholder="https://youtu.be/..." /></label>
      <button class="btn-primary" :disabled="busy">Simpan profil</button>
    </form>

    <section v-if="draft" class="card p-4">
      <h2 class="font-bold">Ikon media sosial</h2>
      <p class="mb-3 text-xs text-ink-muted">Isi URL resmi, centang Aktif, lalu Simpan. Ikon yang tidak aktif tidak tampil.</p>
      <ul v-sortable="reorder" class="space-y-3">
        <li v-for="(s, i) in rows" :key="s.id || `baru-${i}`" class="flex flex-wrap items-center gap-2 border-b border-surface-line pb-3">
          <span data-handle class="cursor-grab touch-none p-2 text-ink-muted" title="Seret untuk mengurutkan"><GripVertical :size="16" /></span>
          <select v-model="s.platform" class="field !w-36" aria-label="Platform"><option v-for="(label, key) in PLATFORMS" :key="key" :value="key">{{ label }}</option></select>
          <input v-model="s.url" class="field min-w-0 flex-1 basis-48" :aria-label="`URL ${PLATFORMS[s.platform]}`" />
          <label class="flex items-center gap-1.5 text-sm"><input v-model="s.is_published" type="checkbox" class="h-4 w-4" />Aktif</label>
          <button type="button" class="btn-outline btn-sm" :disabled="busy" @click="saveSocial(s, i)">Simpan</button>
          <button type="button" class="btn-ghost btn-sm !text-red-700" aria-label="Hapus ikon" @click="removeSocial(s, i)"><Trash2 :size="15" /></button>
        </li>
      </ul>
      <button type="button" class="btn-outline btn-sm mt-3" @click="rows.push({ id: 0, platform: 'instagram', url: 'https://', is_published: true })"><Plus :size="15" />Tambah ikon</button>
    </section>
  </div>
</template>
