<script setup lang="ts">
import { useHead } from '@unhead/vue'

useHead({ title: 'Halaman tidak ditemukan | Floknet', meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<template>
  <main class="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
    <p class="text-5xl font-extrabold text-brand-700">404</p>
    <h1 class="text-xl font-bold">Halaman tidak ditemukan</h1>
    <p class="text-sm text-ink-muted">Alamat yang Anda buka tidak tersedia.</p>
    <router-link to="/" class="btn-primary">Kembali ke halaman utama</router-link>
  </main>
</template>
