<script setup lang="ts">
import PortalContent from './PortalContent.vue'
import type { Portal } from '@/types'
import { themeVars } from '@/utils/portal'

defineProps<{ portal: Portal }>()
</script>

<template>
  <div class="mx-auto h-[640px] w-[320px] overflow-hidden rounded-[36px] border-[10px] border-navy-950 shadow-lift" aria-label="Pratinjau di HP">
    <div class="h-full overflow-y-auto px-3 py-6" :style="{ ...themeVars(portal.profile.theme), background: 'var(--bg)', color: 'var(--bg-ink)' }">
      <PortalContent :portal="portal" preview />
    </div>
  </div>
</template>
