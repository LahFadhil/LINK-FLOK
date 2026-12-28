'use client'
import { useEffect, useRef } from 'react'
import { api } from '@/frontend/lib/api'

export default function RecordView() {
  const sent = useRef(false)
  useEffect(() => {
    if (sent.current) return
    sent.current = true
    const source = new URLSearchParams(location.search).get('utm_source') || ''
    api('/public/views', { method: 'POST', body: { referrer: document.referrer, source } }).catch(() => {})
  }, [])
  return null
}
