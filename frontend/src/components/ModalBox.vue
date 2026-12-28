<script setup lang="ts">
// Dialog bawaan browser: fokus terkunci di dalamnya dan bisa ditutup dengan Esc.
import { onMounted, ref } from 'vue'
import { X } from '@lucide/vue'

defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const el = ref<HTMLDialogElement>()
onMounted(() => el.value?.showModal())
</script>

<template>
  <dialog ref="el" class="w-[min(32rem,calc(100vw-2rem))] rounded-card p-0 text-ink shadow-lift backdrop:bg-navy-950/50" :aria-label="title" @close="emit('close')">
    <div class="flex items-center justify-between border-b border-surface-line px-5 py-3">
      <h2 class="font-bold">{{ title }}</h2>
      <button type="button" class="btn-ghost btn-sm" aria-label="Tutup" @click="emit('close')"><X :size="18" /></button>
    </div>
    <div class="p-5"><slot /></div>
  </dialog>
</template>
