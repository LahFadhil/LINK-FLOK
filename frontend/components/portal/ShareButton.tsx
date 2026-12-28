'use client'
import { useEffect, useState } from 'react'
import { Copy, Download, Share2 } from 'lucide-react'
import Modal from '../ui/Modal'

function ShareModal({ onClose }: { onClose: () => void }) {
  const url = window.location.origin + '/'
  const [qr, setQr] = useState('')
  const [message, setMessage] = useState('')
  const canShare = typeof navigator.share === 'function'

  useEffect(() => {
    // Dimuat saat dibutuhkan saja.
    void import('qrcode').then(({ default: QRCode }) => QRCode.toDataURL(url, { width: 1024, margin: 2, color: { dark: '#0B3B8C' } })).then(setQr)
  }, [url])

  const copy = () => navigator.clipboard.writeText(url).then(
    () => setMessage('Tautan disalin.'),
    () => setMessage('Gagal menyalin. Salin alamat di atas secara manual.'))

  return (
    <Modal title="Bagikan" onClose={onClose}>
      <p className="break-all rounded-btn bg-surface-muted px-3 py-2 text-center text-sm">{url}</p>
      <div className="mt-3 flex justify-center gap-2">
        <button type="button" className="btn-outline" onClick={copy}><Copy size={16} />Salin tautan</button>
        {canShare && <button type="button" className="btn-primary" onClick={() => void navigator.share({ title: 'Floknet', url }).catch(() => {})}><Share2 size={16} />Bagikan</button>}
      </div>
      <p className="mt-2 text-center text-sm" role="status">{message}</p>
      {qr && (
        <>
          <img src={qr} alt="Kode QR halaman tautan Floknet" width={224} height={224} className="mx-auto h-56 w-56" />
          <a href={qr} download="qr-floknet.png" className="btn-outline mt-2 w-full"><Download size={16} />Unduh kode QR</a>
        </>
      )}
    </Modal>
  )
}

export default function ShareButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn-outline btn-sm !min-h-[44px]" onClick={() => setOpen(true)}><Share2 size={16} />Bagikan</button>
      {open && <ShareModal onClose={() => setOpen(false)} />}
    </>
  )
}
