import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = { title: 'Admin Link Floknet', robots: { index: false } }

export default function AdminRoot({ children }: { children: ReactNode }) {
  return children
}
