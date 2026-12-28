import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/api/client'
import type { Link, LinkGroup } from '@/types'

export type LinkBody = Omit<Link, 'id' | 'starts_at' | 'ends_at'> & { starts_at: string | null; ends_at: string | null }

export const useLinksStore = defineStore('links', () => {
  const links = ref<Link[]>([])
  const groups = ref<LinkGroup[]>([])

  async function load() {
    ;[links.value, groups.value] = await Promise.all([api<Link[]>('/admin/links'), api<LinkGroup[]>('/admin/link-groups')])
  }

  async function saveLink(id: number, body: LinkBody) {
    await api(id ? `/admin/links/${id}` : '/admin/links', { method: id ? 'PUT' : 'POST', body })
    await load()
  }

  async function saveGroup(id: number, name: string) {
    await api(id ? `/admin/link-groups/${id}` : '/admin/link-groups', { method: id ? 'PUT' : 'POST', body: { name } })
    await load()
  }

  async function remove(kind: 'links' | 'link-groups', id: number) {
    await api(`/admin/${kind}/${id}`, { method: 'DELETE' })
    await load()
  }

  async function order(kind: 'links' | 'link-groups', ids: number[]) {
    try {
      await api(`/admin/${kind}/order`, { method: 'PUT', body: { ids } })
    } finally {
      await load()
    }
  }

  return { links, groups, load, saveLink, saveGroup, remove, order }
})
