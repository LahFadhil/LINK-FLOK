<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Copy, Download, Share2 } from '@lucide/vue'
import ModalBox from './ModalBox.vue'

defineEmits<{ close: [] }>()
const url = window.location.origin + '/'
const qr = ref('')
const message = ref('')
const canShare = typeof navigator.share === 'function'

onMounted(async () => {
  // Dimuat saat dibutuhkan saja.
  const { default: QRCode } = await import('qrcode')
  qr.value = await QRCode.toDataURL(url, { width: 1024, margin: 2, color: { dark: '#0B3B8C' } })
})

async function copy() {
  try {
    await navigator.clipboard.writeText(url)
    message.value = 'Tautan disalin.'
  } catch {
    message.value = 'Gagal menyalin. Salin alamat di atas secara manual.'
  }
}

async function share() {
  try {
    await navigator.share({ title: 'Floknet', url })
  } catch {
    /* dibatalkan pengguna */
  }
}
</script>

<template>
  <ModalBox title="Bagikan" @close="$emit('close')">
    <p class="break-all rounded-btn bg-surface-muted px-3 py-2 text-center text-sm">{{ url }}</p>
    <div class="mt-3 flex justify-center gap-2">
      <button type="button" class="btn-outline" @click="copy"><Copy :size="16" />Salin tautan</button>
      <button v-if="canShare" type="button" class="btn-primary" @click="share"><Share2 :size="16" />Bagikan</button>
    </div>
    <p class="mt-2 text-center text-sm" role="status">{{ message }}</p>
    <img v-if="qr" :src="qr" alt="Kode QR halaman tautan Floknet" width="224" height="224" class="mx-auto h-56 w-56" />
    <a v-if="qr" :href="qr" download="qr-floknet.png" class="btn-outline mt-2 w-full"><Download :size="16" />Unduh kode QR</a>
  </ModalBox>
</template>
