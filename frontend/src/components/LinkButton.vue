<script setup lang="ts">
import { computed } from 'vue'
import type { PublicLink } from '@/types'
import { LUCIDE_ICONS } from '@/utils/icons'
import SocialIcon from './SocialIcon.vue'

const props = defineProps<{ link: PublicLink; featured?: boolean; preview?: boolean }>()
const icon = computed(() => LUCIDE_ICONS[props.link.icon])
</script>

<template>
  <!-- <a> biasa: /go/:slug ditangani server agar klik tercatat. -->
  <component :is="preview ? 'div' : 'a'" :href="preview ? undefined : `/go/${link.slug}`" rel="noopener"
    class="muncul flex min-h-[56px] w-full items-center gap-3 border px-3 py-2 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.98]"
    :class="featured ? 'border-transparent' : 'border-surface-line bg-white text-ink'"
    :style="featured ? { borderRadius: 'var(--radius)', background: 'var(--accent)', color: 'var(--accent-ink)' } : { borderRadius: 'var(--radius)' }">
    <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full" :class="featured ? 'bg-white/25' : 'bg-surface-muted text-navy-800'">
      <img v-if="link.image" :src="link.image" alt="" width="40" height="40" loading="lazy" class="h-full w-full object-cover" />
      <component :is="icon" v-else-if="icon" :size="20" aria-hidden="true" />
      <SocialIcon v-else :name="link.icon" />
    </span>
    <span class="min-w-0 flex-1 text-center">
      <span class="block break-words text-sm font-semibold">{{ link.title }}</span>
      <span v-if="link.subtitle" class="block text-xs" :class="!featured && 'text-ink-muted'">{{ link.subtitle }}</span>
    </span>
    <span class="w-10 shrink-0" aria-hidden="true" />
  </component>
</template>
