import { Briefcase, FileText, Gift, Globe, LifeBuoy, Link, Mail, MapPin, Monitor, Phone, Video, type LucideIcon } from 'lucide-react'
import { PLATFORMS } from './portal'

export const LUCIDE_ICONS: Record<string, LucideIcon> = {
  link: Link, globe: Globe, mail: Mail, phone: Phone, 'map-pin': MapPin, monitor: Monitor,
  video: Video, 'life-buoy': LifeBuoy, briefcase: Briefcase, gift: Gift, 'file-text': FileText
}

export const ICON_OPTIONS: { value: string; label: string }[] = [
  ...Object.entries(PLATFORMS).filter(([k]) => k !== 'website').map(([value, label]) => ({ value, label })),
  { value: 'link', label: 'Tautan' }, { value: 'globe', label: 'Website' }, { value: 'mail', label: 'Email' },
  { value: 'phone', label: 'Telepon' }, { value: 'map-pin', label: 'Lokasi' }, { value: 'monitor', label: 'Aplikasi' },
  { value: 'video', label: 'Video' }, { value: 'life-buoy', label: 'Bantuan' }, { value: 'briefcase', label: 'Lowongan' },
  { value: 'gift', label: 'Promo' }, { value: 'file-text', label: 'Formulir' }
]
