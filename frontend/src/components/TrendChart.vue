<script setup lang="ts">
// Grafik garis harian: dua seri pada satu sumbu, dengan penunjuk dan tabel.
import { computed, ref } from 'vue'

const props = defineProps<{ data: { date: string; views: number; clicks: number }[] }>()
const series = [
  { key: 'views', label: 'Kunjungan', color: '#0284C7' },
  { key: 'clicks', label: 'Klik', color: '#EB6834' }
] as const

const W = 640, H = 220, L = 36, R = 8, T = 10, B = 24
// Skala dibulatkan ke kelipatan 4 agar label sumbu selalu bilangan bulat.
const max = computed(() => Math.max(1, Math.ceil(Math.max(0, ...props.data.flatMap((d) => [d.views, d.clicks])) / 4)) * 4)
const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, props.data.length - 1)
const y = (v: number) => T + (1 - v / max.value) * (H - T - B)
const points = (key: 'views' | 'clicks') => props.data.map((d, i) => `${x(i)},${y(d[key])}`).join(' ')
const label = (date: string) => new Date(date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })

const hover = ref<number | null>(null)
function move(e: PointerEvent) {
  const box = (e.currentTarget as SVGElement).getBoundingClientRect()
  const px = ((e.clientX - box.left) / box.width) * W
  const i = Math.round(((px - L) / (W - L - R)) * (props.data.length - 1))
  hover.value = Math.min(props.data.length - 1, Math.max(0, i))
}
</script>

<template>
  <figure>
    <figcaption class="mb-2 flex flex-wrap gap-4 text-xs text-ink-soft">
      <span v-for="s in series" :key="s.key" class="flex items-center gap-1.5"><i class="h-0.5 w-4" :style="{ background: s.color }" />{{ s.label }}</span>
      <span v-if="hover !== null && data[hover]" class="ml-auto font-semibold" role="status">{{ label(data[hover].date) }}: {{ data[hover].views }} kunjungan, {{ data[hover].clicks }} klik</span>
    </figcaption>
    <svg :viewBox="`0 0 ${W} ${H}`" class="w-full touch-pan-y" role="img" aria-label="Grafik kunjungan dan klik per hari" @pointermove="move" @pointerdown="move" @pointerleave="hover = null">
      <g v-for="t in 5" :key="t">
        <line :x1="L" :x2="W - R" :y1="y((max * (t - 1)) / 4)" :y2="y((max * (t - 1)) / 4)" stroke="#E2E8F0" />
        <text :x="L - 6" :y="y((max * (t - 1)) / 4) + 4" text-anchor="end" font-size="11" fill="#64748B">{{ (max * (t - 1)) / 4 }}</text>
      </g>
      <line v-if="hover !== null" :x1="x(hover)" :x2="x(hover)" :y1="T" :y2="H - B" stroke="#64748B" stroke-dasharray="3 3" />
      <polyline v-for="s in series" :key="s.key" :points="points(s.key)" fill="none" :stroke="s.color" stroke-width="2" stroke-linejoin="round" />
      <template v-if="hover !== null && data[hover]">
        <circle v-for="s in series" :key="s.key" :cx="x(hover)" :cy="y(data[hover][s.key])" r="4" :fill="s.color" stroke="#fff" stroke-width="2" />
      </template>
      <text v-if="data.length" :x="L" :y="H - 6" font-size="11" fill="#64748B">{{ label(data[0].date) }}</text>
      <text v-if="data.length" :x="W - R" :y="H - 6" font-size="11" text-anchor="end" fill="#64748B">{{ label(data[data.length - 1].date) }}</text>
    </svg>
    <details class="mt-2 text-sm">
      <summary class="cursor-pointer font-semibold text-brand-700">Lihat sebagai tabel</summary>
      <table class="mt-2 w-full text-left">
        <thead><tr><th>Tanggal</th><th class="text-right">Kunjungan</th><th class="text-right">Klik</th></tr></thead>
        <tbody><tr v-for="d in data" :key="d.date" class="border-t border-surface-line"><td>{{ label(d.date) }}</td><td class="text-right tabular-nums">{{ d.views }}</td><td class="text-right tabular-nums">{{ d.clicks }}</td></tr></tbody>
      </table>
    </details>
  </figure>
</template>
