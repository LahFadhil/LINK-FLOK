<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Download } from '@lucide/vue'
import TrendChart from '@/components/TrendChart.vue'
import { useAction } from '@/composables/useAction'
import { useStatsStore } from '@/stores/stats'

const store = useStatsStore()
const { error, run } = useAction()
const days = ref(7)
const load = () => run(() => store.load(days.value))
onMounted(load)

function pick(d: number) {
  days.value = d
  void load()
}

const tiles = computed(() => {
  const t = store.stats?.totals
  if (!t) return []
  return [
    { label: 'Kunjungan', value: t.views },
    { label: 'Klik tautan', value: t.clicks },
    { label: 'Pengunjung unik harian', value: t.visitors },
    { label: 'Rasio klik', value: t.visitors ? Math.round((t.clicking_visitors / t.visitors) * 100) + '%' : '–' }
  ]
})
</script>

<template>
  <div class="space-y-4">
    <p v-if="error" class="error-box" role="alert">{{ error }}</p>
    <div class="flex flex-wrap gap-2">
      <button v-for="d in [7, 30, 90]" :key="d" type="button" :class="days === d ? 'btn-primary btn-sm' : 'btn-outline btn-sm'" :aria-pressed="days === d" @click="pick(d)">{{ d }} hari</button>
      <button type="button" class="btn-outline btn-sm ml-auto" @click="run(() => store.exportCsv(days))"><Download :size="15" />Ekspor CSV</button>
    </div>
    <template v-if="store.stats">
      <dl class="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div v-for="t in tiles" :key="t.label" class="card p-3"><dt class="text-xs text-ink-muted">{{ t.label }}</dt><dd class="text-2xl font-extrabold text-navy-900">{{ t.value }}</dd></div>
      </dl>
      <div class="card p-4"><TrendChart :data="store.stats.daily" /></div>
      <div class="grid items-start gap-4 md:grid-cols-2">
        <section class="card p-4">
          <h2 class="mb-2 font-bold">Klik per tautan</h2>
          <table class="w-full text-sm"><tbody>
            <tr v-for="l in store.stats.links" :key="l.id" class="border-t border-surface-line"><td class="py-1.5">{{ l.title }}</td><td class="text-right font-semibold tabular-nums">{{ l.clicks }}</td></tr>
          </tbody></table>
        </section>
        <section class="card p-4">
          <h2 class="mb-2 font-bold">Sumber kunjungan</h2>
          <p v-if="!store.stats.sources.length" class="text-sm text-ink-muted">Belum ada data.</p>
          <table v-else class="w-full text-sm"><tbody>
            <tr v-for="s in store.stats.sources" :key="s.source" class="border-t border-surface-line"><td class="break-all py-1.5">{{ s.source }}</td><td class="text-right font-semibold tabular-nums">{{ s.views }}</td></tr>
          </tbody></table>
          <p class="mt-2 text-xs text-ink-muted">Tambahkan ?utm_source=instagram pada tautan di bio agar sumbernya tercatat.</p>
        </section>
      </div>
    </template>
  </div>
</template>
