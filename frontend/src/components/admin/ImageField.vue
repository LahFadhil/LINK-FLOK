<script setup lang="ts">
import { ImagePlus, Trash2 } from '@lucide/vue'
import { api } from '@/api/client'
import { useAction } from '@/composables/useAction'

const model = defineModel<string>({ default: '' })
defineProps<{ label: string }>()
const { busy, error, run } = useAction()

function upload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  void run(async () => {
    if (file.size > 2 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 2 MB.')
    const body = new FormData()
    body.append('file', file)
    model.value = (await api<{ path: string }>('/admin/media', { method: 'POST', body })).path
  })
}
</script>

<template>
  <div>
    <span class="field-label">{{ label }}</span>
    <div class="flex items-center gap-3">
      <img v-if="model" :src="model" alt="" class="h-16 w-24 rounded-btn border border-surface-line object-contain" />
      <label class="btn-outline btn-sm cursor-pointer focus-within:ring-2 focus-within:ring-navy-800">
        <ImagePlus :size="15" />{{ busy ? 'Mengunggah…' : model ? 'Ganti' : 'Unggah gambar' }}
        <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" :disabled="busy" @change="upload" />
      </label>
      <button v-if="model" type="button" class="btn-ghost btn-sm !text-red-700" :aria-label="`Hapus ${label}`" @click="model = ''"><Trash2 :size="15" /></button>
    </div>
    <p class="mt-1 text-xs text-ink-muted">JPG, PNG, atau WebP, maksimal 2 MB.</p>
    <p v-if="error" class="mt-1 text-xs font-medium text-red-700" role="alert">{{ error }}</p>
  </div>
</template>
