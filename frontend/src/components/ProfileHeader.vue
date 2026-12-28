<script setup lang="ts">
import type { Profile } from '@/types'

defineProps<{ profile: Profile; preview?: boolean }>()
</script>

<template>
  <header class="text-center">
    <img v-if="profile.logo" :src="profile.logo" :alt="`Logo ${profile.name}`" width="240" height="78" fetchpriority="high"
      class="mx-auto h-[78px] w-60 rounded-btn bg-white object-contain p-2" />
    <component :is="preview ? 'p' : 'h1'" class="mt-3 text-xl font-extrabold" :style="{ color: 'var(--title)' }">{{ profile.name }}</component>
    <p v-if="profile.bio" class="mt-1 text-sm">{{ profile.bio }}</p>
  </header>
</template>
