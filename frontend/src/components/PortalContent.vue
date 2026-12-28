<script setup lang="ts">
// Isi portal; dipakai halaman publik dan pratinjau di panel admin.
import { computed } from 'vue'
import type { Portal } from '@/types'
import LinkButton from './LinkButton.vue'
import ProfileHeader from './ProfileHeader.vue'
import SocialRow from './SocialRow.vue'
import YoutubeEmbed from './YoutubeEmbed.vue'

const props = defineProps<{ portal: Portal; preview?: boolean; loading?: boolean }>()

const featured = computed(() => props.portal.links.filter((l) => l.is_featured))
const sections = computed(() => {
  const rest = props.portal.links.filter((l) => !l.is_featured)
  const known = new Set(props.portal.groups.map((g) => g.id))
  return [
    ...props.portal.groups.map((g) => ({ id: g.id, name: g.name, links: rest.filter((l) => l.group_id === g.id) })),
    { id: 0, name: 'Lainnya', links: rest.filter((l) => !l.group_id || !known.has(l.group_id)) }
  ].filter((s) => s.links.length)
})
const year = new Date().getFullYear()
</script>

<template>
  <ProfileHeader :profile="portal.profile" :preview="preview" />
  <SocialRow :socials="portal.socials" :preview="preview" />

  <div v-if="loading" class="mt-6 space-y-3" aria-label="Memuat tautan" role="status">
    <div v-for="i in 5" :key="i" class="h-14 animate-pulse rounded-btn bg-black/5" />
  </div>

  <div v-if="featured.length" class="mt-6 space-y-3">
    <LinkButton v-for="l in featured" :key="l.id" :link="l" featured :preview="preview" />
  </div>

  <section v-for="s in sections" :key="s.id" class="mt-6">
    <h2 class="mb-2 text-center text-xs font-bold uppercase tracking-wider" :style="{ color: 'var(--bg-ink)' }">{{ s.name }}</h2>
    <div class="space-y-3">
      <LinkButton v-for="l in s.links" :key="l.id" :link="l" :preview="preview" />
    </div>
  </section>

  <YoutubeEmbed v-if="portal.profile.video_url" :url="portal.profile.video_url" :preview="preview" />

  <footer class="mt-10 space-y-1 text-center text-xs">
    <p><component :is="preview ? 'span' : 'a'" :href="preview ? undefined : 'https://floknet.id'" class="inline-block px-2 py-1.5 font-semibold underline">floknet.id</component></p>
    <p>© {{ year }} {{ portal.profile.name }}</p>
    <p>Kami mencatat kunjungan dan klik secara anonim untuk statistik. Alamat IP tidak disimpan.</p>
  </footer>
</template>
