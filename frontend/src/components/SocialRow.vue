<script setup lang="ts">
import type { Social } from '@/types'
import { PLATFORMS } from '@/utils/portal'
import SocialIcon from './SocialIcon.vue'

defineProps<{ socials: Social[]; preview?: boolean }>()
</script>

<template>
  <ul v-if="socials.length" class="mt-4 flex flex-wrap justify-center gap-3" aria-label="Media sosial">
    <li v-for="s in socials" :key="s.id">
      <component :is="preview ? 'span' : 'a'" :href="preview ? undefined : s.url" target="_blank" rel="noopener"
        class="flex h-12 w-12 items-center justify-center rounded-full border border-surface-line bg-white text-navy-800 shadow-card transition hover:-translate-y-0.5"
        :aria-label="preview ? undefined : `${PLATFORMS[s.platform] || s.platform} Floknet`">
        <SocialIcon :name="s.platform" />
      </component>
    </li>
  </ul>
</template>
