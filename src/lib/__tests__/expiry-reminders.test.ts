import { describe, expect, it } from 'vitest'
import { buildExpiryChangedMessage, buildExpiryDigest, selectDueItems, type ExpiringItem } from '@/lib/expiry-reminders'

const now = new Date('2026-12-10T02:00:00Z') // 10 Dec 2026, 09:00 WIB
const thresholds = { critical: 7, warning: 30, reminder: 90 }
const inDays = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000)

describe('selectDueItems', () => {
  const item = (name: string, days: number | null): ExpiringItem => ({ kind: 'domain', name, expiryDate: days === null ? null : inDays(days) })

  it('picks the reminder and warning days, the critical window and the first expired week', () => {
    const due = selectDueItems(
      [item('d90', 90), item('d89', 89), item('d30', 30), item('d8', 8), item('d7', 7), item('d0', 0), item('dm7', -7), item('dm8', -8), item('none', null)],
      thresholds,
      now
    )
    expect(due.map(d => d.name)).toEqual(['dm7', 'd0', 'd7', 'd30', 'd90'])
  })

  it('sorts soonest first', () => {
    const due = selectDueItems([item('b', 3), item('a', 3), item('c', -1)], thresholds, now)
    expect(due.map(d => [d.name, d.daysLeft])).toEqual([['c', -1], ['a', 3], ['b', 3]])
  })
})

describe('buildExpiryDigest', () => {
  it('groups items by urgency', () => {
    const due = selectDueItems(
      [
        { kind: 'domain', name: 'lewat.com', expiryDate: inDays(-2) },
        { kind: 'server', name: 'VPS Utama', expiryDate: inDays(1) },
        { kind: 'domain', name: 'nanti.id', expiryDate: inDays(30) },
      ],
      thresholds,
      now
    )
    const message = buildExpiryDigest(due, thresholds, 'Aset Kami', now)
    expect(message).toContain('Pengingat kedaluwarsa — Aset Kami')
    expect(message).toMatch(/Sudah kedaluwarsa\n• lewat\.com \(domain\) — lewat 2 hari/)
    expect(message).toMatch(/Segera perpanjang \(≤ 7 hari\)\n• VPS Utama \(server\) — besok/)
    expect(message).toMatch(/Mulai direncanakan\n• nanti\.id \(domain\) — 30 hari lagi/)
  })
})

describe('buildExpiryChangedMessage', () => {
  it('says renewed when the date moved forward', () => {
    expect(buildExpiryChangedMessage('contoh.com', inDays(5), inDays(370), 'App')).toContain('Domain diperpanjang')
    expect(buildExpiryChangedMessage('contoh.com', inDays(370), inDays(5), 'App')).toContain('Tanggal kedaluwarsa berubah')
  })
})
