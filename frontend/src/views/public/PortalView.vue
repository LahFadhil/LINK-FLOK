<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useHead } from '@unhead/vue'
import { Share2 } from '@lucide/vue'
import PortalContent from '@/components/PortalContent.vue'
import ShareModal from '@/components/ShareModal.vue'
import { usePortalStore } from '@/stores/portal'
import { themeVars } from '@/utils/portal'

const store = usePortalStore()
const sharing = ref(false)
const vars = computed(() => themeVars(store.portal.profile.theme))

const site = import.meta.env.VITE_SITE_URL || 'https://link.floknet.id'
const title = 'Floknet | Tautan dan media sosial resmi'
const description = 'Semua tautan resmi Floknet: WhatsApp, website, layanan sekolah digital, dan media sosial.'
useHead({
  title,
  meta: [
    { name: 'description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: site + '/' },
    { property: 'og:image', content: site + '/og.png' },
    { name: 'twitter:card', content: 'summary_large_image' }
  ],
  link: [{ rel: 'canonical', href: site + '/' }],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Floknet', url: 'https://floknet.id', logo: site + '/logo.png', email: 'admin@floknet.id' })
  }]
})

onMounted(() => {
  void store.load()
  store.recordView()
})
</script>

<template>
  <div class="min-h-screen px-4 py-6" :style="{ ...vars, background: 'var(--bg)', color: 'var(--bg-ink)' }">
    <div class="mx-auto max-w-[480px]">
      <div class="flex justify-end">
        <button type="button" class="btn-outline btn-sm !min-h-[44px]" @click="sharing = true"><Share2 :size="16" />Bagikan</button>
      </div>
      <main>
        <div v-if="store.error" class="error-box mb-4" role="alert">
          {{ store.error }} <button type="button" class="font-bold underline" @click="store.load()">Coba lagi</button>
        </div>
        <PortalContent :portal="store.portal" :loading="store.loading" />
      </main>
    </div>
    <ShareModal v-if="sharing" @close="sharing = false" />
  </div>
</template>
