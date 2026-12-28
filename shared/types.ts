// Cermin struct dan kolom API Go. Kolom waktu berupa epoch milidetik.
export type Role = 'super_admin' | 'editor'

export interface AdminInfo {
  id: number
  username: string
  email: string
  role: Role
}

export interface Theme {
  accent?: string
  title?: string
  background?: string
  button_shape?: '' | 'rounded' | 'pill' | 'square'
  /** Urutan blok halaman publik: 'socials', 'featured', 'video', 'group:{id}' (0 = Lainnya). */
  order?: string[]
}

export interface Profile {
  name: string
  bio: string
  logo: string
  whatsapp: string
  wa_message?: string
  video_url: string
  theme: Theme
}

export interface Social {
  id: number
  platform: string
  url: string
  is_published?: boolean
}

export interface LinkGroup {
  id: number
  name: string
}

export interface PublicLink {
  id: number
  group_id: number | null
  slug: string
  title: string
  subtitle: string
  icon: string
  image: string
  is_featured: boolean
}

export interface Link extends PublicLink {
  url: string
  is_published: boolean
  starts_at: number | null
  ends_at: number | null
}

export interface Portal {
  profile: Profile
  socials: Social[]
  groups: LinkGroup[]
  links: PublicLink[]
}

export interface Stats {
  days: number
  totals: { views: number; clicks: number; visitors: number; clicking_visitors: number }
  daily: { date: string; views: number; clicks: number }[]
  links: { id: number; title: string; clicks: number }[]
  sources: { source: string; views: number }[]
}
