<script setup lang="ts">
// Pemutar baru dimuat setelah diketuk agar halaman tetap ringan.
import { computed, ref } from 'vue'
import { Play } from '@lucide/vue'
import { youtubeId } from '@/utils/portal'

const props = defineProps<{ url: string; preview?: boolean }>()
const id = computed(() => youtubeId(props.url))
const playing = ref(false)
</script>

<template>
  <div v-if="id" class="mt-6 aspect-video overflow-hidden rounded-card bg-navy-950">
    <iframe v-if="playing" class="h-full w-full" :src="`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`" title="Video Floknet"
      allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen />
    <button v-else type="button" class="relative block h-full w-full" aria-label="Putar video Floknet" :disabled="preview" @click="playing = true">
      <img :src="`https://i.ytimg.com/vi/${id}/hqdefault.jpg`" alt="" width="480" height="360" loading="lazy" class="h-full w-full object-cover" />
      <span class="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-navy-950/80 text-white"><Play :size="24" /></span>
    </button>
  </div>
</template>
