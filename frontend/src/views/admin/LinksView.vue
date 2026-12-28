<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { GripVertical, Pencil, Plus, Star, Trash2 } from '@lucide/vue'
import ImageField from '@/components/admin/ImageField.vue'
import ModalBox from '@/components/ModalBox.vue'
import { moved, vSortable } from '@/composables/sortable'
import { useAction } from '@/composables/useAction'
import { useLinksStore, type LinkBody } from '@/stores/links'
import type { Link, LinkGroup } from '@/types'
import { ICON_OPTIONS } from '@/utils/icons'
import { fromLocalInput, toLocalInput } from '@/utils/portal'

const store = useLinksStore()
const { busy, error, run } = useAction()
const form = useAction()
onMounted(() => run(store.load))

const sections = computed(() => [
  ...store.groups.map((g) => ({ id: g.id, name: g.name, links: store.links.filter((l) => l.group_id === g.id) })),
  { id: 0, name: 'Tanpa kelompok', links: store.links.filter((l) => !l.group_id) }
])

function status(l: Link): { label: string; cls: string } {
  const now = Date.now()
  if (!l.is_published) return { label: 'Nonaktif', cls: 'bg-surface-muted text-ink-soft' }
  if (l.starts_at && l.starts_at > now) return { label: 'Terjadwal', cls: 'bg-amber-100 text-amber-900' }
  if (l.ends_at && l.ends_at <= now) return { label: 'Berakhir', cls: 'bg-red-100 text-red-800' }
  return { label: 'Tayang', cls: 'bg-green-100 text-green-800' }
}

function reorder(sectionId: number, from: number, to: number) {
  const ids = sections.value.flatMap((s) => (s.id === sectionId ? moved(s.links, from, to) : s.links).map((l) => l.id))
  void run(() => store.order('links', ids))
}

const reorderGroups = (from: number, to: number) => void run(() => store.order('link-groups', moved(store.groups, from, to).map((g) => g.id)))

// ----- Formulir tautan -----
type Draft = Omit<LinkBody, 'starts_at' | 'ends_at'> & { id: number; starts: string; ends: string }
const draft = ref<Draft | null>(null)

function edit(l?: Link) {
  form.error.value = ''
  draft.value = l
    ? { ...l, starts: toLocalInput(l.starts_at), ends: toLocalInput(l.ends_at) }
    : { id: 0, group_id: store.groups[0]?.id ?? null, slug: '', title: '', subtitle: '', url: 'https://', icon: 'link', image: '', is_featured: false, is_published: true, starts: '', ends: '' }
}

async function save() {
  const d = draft.value!
  const body: LinkBody = {
    group_id: d.group_id, slug: d.slug, title: d.title, subtitle: d.subtitle, url: d.url, icon: d.icon, image: d.image,
    is_featured: d.is_featured, is_published: d.is_published, starts_at: fromLocalInput(d.starts), ends_at: fromLocalInput(d.ends)
  }
  if (await form.run(() => store.saveLink(d.id, body))) draft.value = null
}

function toggle(l: Link) {
  const body: LinkBody = { ...l, is_published: !l.is_published, starts_at: l.starts_at ? new Date(l.starts_at).toISOString() : null, ends_at: l.ends_at ? new Date(l.ends_at).toISOString() : null }
  void run(() => store.saveLink(l.id, body))
}

function removeLink(l: Link) {
  if (confirm(`Hapus tautan "${l.title}"?`)) void run(() => store.remove('links', l.id))
}

// ----- Kelompok -----
const newGroup = ref('')
async function addGroup() {
  if (await run(() => store.saveGroup(0, newGroup.value))) newGroup.value = ''
}
function renameGroup(g: LinkGroup) {
  const name = prompt('Nama kelompok', g.name)
  if (name && name !== g.name) void run(() => store.saveGroup(g.id, name))
}
function removeGroup(g: LinkGroup) {
  if (confirm(`Hapus kelompok "${g.name}"? Tautannya tidak ikut terhapus.`)) void run(() => store.remove('link-groups', g.id))
}
</script>

<template>
  <div class="space-y-6">
    <p v-if="error" class="error-box" role="alert">{{ error }}</p>
    <button type="button" class="btn-primary" @click="edit()"><Plus :size="16" />Tambah tautan</button>

    <section v-for="s in sections" :key="s.id" v-show="s.id || s.links.length">
      <h2 class="mb-2 text-sm font-bold">{{ s.name }}</h2>
      <p v-if="!s.links.length" class="text-sm text-ink-muted">Belum ada tautan.</p>
      <ul v-sortable="(a: number, b: number) => reorder(s.id, a, b)" class="space-y-2">
        <li v-for="l in s.links" :key="l.id" class="card flex flex-wrap items-center gap-2 p-2">
          <span data-handle class="cursor-grab touch-none p-2 text-ink-muted" title="Seret untuk mengurutkan"><GripVertical :size="18" /></span>
          <div class="min-w-0 flex-1 basis-40">
            <p class="flex items-center gap-1.5 text-sm font-semibold">
              <Star v-if="l.is_featured" :size="14" class="shrink-0 fill-amber-400 text-amber-600" aria-label="Sorotan" />
              <span class="truncate">{{ l.title }}</span>
            </p>
            <p class="truncate text-xs text-ink-muted">{{ l.url }}</p>
          </div>
          <span class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="status(l).cls">{{ status(l).label }}</span>
          <button type="button" class="btn-outline btn-sm" :disabled="busy" @click="toggle(l)">{{ l.is_published ? 'Nonaktifkan' : 'Aktifkan' }}</button>
          <button type="button" class="btn-ghost btn-sm" :aria-label="`Ubah ${l.title}`" @click="edit(l)"><Pencil :size="16" /></button>
          <button type="button" class="btn-ghost btn-sm !text-red-700" :aria-label="`Hapus ${l.title}`" @click="removeLink(l)"><Trash2 :size="16" /></button>
        </li>
      </ul>
    </section>

    <section class="card p-4">
      <h2 class="mb-3 font-bold">Kelompok tautan</h2>
      <ul v-sortable="reorderGroups" class="space-y-1">
        <li v-for="g in store.groups" :key="g.id" class="flex items-center gap-2">
          <span data-handle class="cursor-grab touch-none p-2 text-ink-muted" title="Seret untuk mengurutkan"><GripVertical :size="16" /></span>
          <span class="flex-1 text-sm">{{ g.name }}</span>
          <button type="button" class="btn-ghost btn-sm" :aria-label="`Ubah nama ${g.name}`" @click="renameGroup(g)"><Pencil :size="15" /></button>
          <button type="button" class="btn-ghost btn-sm !text-red-700" :aria-label="`Hapus ${g.name}`" @click="removeGroup(g)"><Trash2 :size="15" /></button>
        </li>
      </ul>
      <form class="mt-3 flex gap-2" @submit.prevent="addGroup">
        <input v-model="newGroup" class="field" required maxlength="60" placeholder="Nama kelompok baru" aria-label="Nama kelompok baru" />
        <button class="btn-outline" :disabled="busy">Tambah</button>
      </form>
    </section>

    <ModalBox v-if="draft" :title="draft.id ? 'Ubah tautan' : 'Tambah tautan'" @close="draft = null">
      <form class="space-y-3" @submit.prevent="save">
        <p v-if="form.error.value" class="error-box" role="alert">{{ form.error.value }}</p>
        <label class="block"><span class="field-label">Judul</span><input v-model="draft.title" class="field" required maxlength="60" placeholder="Maksimal sekitar 40 karakter" /></label>
        <label class="block"><span class="field-label">Keterangan (opsional)</span><input v-model="draft.subtitle" class="field" maxlength="100" /></label>
        <label class="block"><span class="field-label">URL tujuan</span><input v-model="draft.url" class="field" required placeholder="https://, mailto:, atau tel:" /></label>
        <p class="text-xs text-ink-muted">Untuk WhatsApp pakai https://wa.me/628xxx; pesan pembuka dari Profil ditambahkan otomatis.</p>
        <label class="block"><span class="field-label">Slug (kosongkan untuk otomatis)</span><input v-model="draft.slug" class="field" maxlength="60" /></label>
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block"><span class="field-label">Kelompok</span>
            <select v-model="draft.group_id" class="field">
              <option :value="null">Tanpa kelompok</option>
              <option v-for="g in store.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
            </select>
          </label>
          <label class="block"><span class="field-label">Ikon</span>
            <select v-model="draft.icon" class="field"><option v-for="o in ICON_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option></select>
          </label>
          <label class="block"><span class="field-label">Tampil mulai</span><input v-model="draft.starts" type="datetime-local" class="field" /></label>
          <label class="block"><span class="field-label">Sampai</span><input v-model="draft.ends" type="datetime-local" class="field" /></label>
        </div>
        <ImageField v-model="draft.image" label="Gambar kecil (opsional, menggantikan ikon)" />
        <label class="flex items-center gap-2 text-sm"><input v-model="draft.is_published" type="checkbox" class="h-4 w-4" />Aktif</label>
        <label class="flex items-center gap-2 text-sm"><input v-model="draft.is_featured" type="checkbox" class="h-4 w-4" />Jadikan tautan sorotan</label>
        <button class="btn-primary w-full" :disabled="form.busy.value">Simpan</button>
      </form>
    </ModalBox>
  </div>
</template>
