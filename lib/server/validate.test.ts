import assert from 'node:assert/strict'
import { test } from 'node:test'
import { csvCell, normalizePhone, slugify, validURL, withWAMessage } from './validate.ts'

test('validasi URL', () => {
  for (const u of ['https://floknet.id/paket', 'mailto:admin@floknet.id', 'tel:+6281181110076']) assert.ok(validURL(u), u)
  for (const u of ['', 'http://floknet.id', 'javascript:alert(1)', 'data:text/html,x', 'https://', '//floknet.id', 'https://a@evil.com', 'https://floknet.id/a b'])
    assert.ok(!validURL(u), u)
})

test('pesan pembuka WhatsApp', () => {
  assert.equal(withWAMessage('https://wa.me/628123', 'Halo Floknet'), 'https://wa.me/628123?text=Halo%20Floknet')
  for (const u of ['https://wa.me/628123?text=Hai', 'https://floknet.id']) assert.equal(withWAMessage(u, 'Halo'), u)
})

test('nomor, slug, dan CSV', () => {
  assert.equal(normalizePhone('0811-8111-0076'), '6281181110076')
  assert.equal(normalizePhone('+62 811 8111 0076'), '6281181110076')
  assert.equal(slugify('  Konsultasi Gratis via WhatsApp! '), 'konsultasi-gratis-via-whatsapp')
  assert.equal(csvCell('=1+1'), "'=1+1")
  assert.equal(csvCell('a,b'), '"a,b"')
})
