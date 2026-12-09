// Which domains and servers the daily WhatsApp reminder mentions, and the message text.
// Pure functions (no database), so they can be unit tested.

import { daysUntil } from '@/lib/expiry'

export interface ExpiryThresholds {
  /** Remind every day from this many days before expiry */
  critical: number
  /** One reminder on exactly this many days before expiry */
  warning: number
  /** One early reminder on exactly this many days before expiry */
  reminder: number
}

export interface ExpiringItem {
  kind: 'domain' | 'server'
  name: string
  expiryDate: Date | string | null
}

export interface DueItem extends ExpiringItem {
  daysLeft: number
}

/** Expired items keep appearing for this many days, then stop (they are someone's decision by then) */
export const EXPIRED_REMINDER_DAYS = 7

/**
 * Items to mention today: every day once within `critical` days or up to a week past expiry,
 * and once on the `warning` and `reminder` days. Sorted soonest first.
 */
export function selectDueItems(items: ExpiringItem[], thresholds: ExpiryThresholds, now: Date = new Date()): DueItem[] {
  const due: DueItem[] = []
  for (const item of items) {
    const daysLeft = daysUntil(item.expiryDate, now)
    if (daysLeft === null) continue
    const isDue =
      (daysLeft < 0 && daysLeft >= -EXPIRED_REMINDER_DAYS) ||
      (daysLeft >= 0 && daysLeft <= thresholds.critical) ||
      daysLeft === thresholds.warning ||
      daysLeft === thresholds.reminder
    if (isDue) due.push({ ...item, daysLeft })
  }
  return due.sort((a, b) => a.daysLeft - b.daysLeft || a.name.localeCompare(b.name))
}

const KIND_LABEL: Record<ExpiringItem['kind'], string> = { domain: 'domain', server: 'server' }

function formatDate(date: Date | string | null): string {
  if (!date) return ''
  return new Date(date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' })
}

function describe(item: DueItem): string {
  const when =
    item.daysLeft < 0 ? `lewat ${-item.daysLeft} hari` :
    item.daysLeft === 0 ? 'HARI INI' :
    item.daysLeft === 1 ? 'besok' :
    `${item.daysLeft} hari lagi`
  return `• ${item.name} (${KIND_LABEL[item.kind]}) — ${when}, ${formatDate(item.expiryDate)}`
}

/** One WhatsApp message listing everything due today, grouped by urgency */
export function buildExpiryDigest(items: DueItem[], thresholds: ExpiryThresholds, appName: string, now: Date = new Date()): string {
  const expired = items.filter(i => i.daysLeft < 0)
  const critical = items.filter(i => i.daysLeft >= 0 && i.daysLeft <= thresholds.critical)
  const upcoming = items.filter(i => i.daysLeft > thresholds.critical)

  const sections: string[] = [`🔔 Pengingat kedaluwarsa — ${appName}\n${formatDate(now)}`]
  if (expired.length) sections.push(`🚨 Sudah kedaluwarsa\n${expired.map(describe).join('\n')}`)
  if (critical.length) sections.push(`⚠️ Segera perpanjang (≤ ${thresholds.critical} hari)\n${critical.map(describe).join('\n')}`)
  if (upcoming.length) sections.push(`📋 Mulai direncanakan\n${upcoming.map(describe).join('\n')}`)
  return sections.join('\n\n')
}

/** Message after a WHOIS refresh found a new expiry date (usually: the domain was renewed) */
export function buildExpiryChangedMessage(domain: string, before: Date | null, after: Date | null, appName: string): string {
  const from = before ? formatDate(before) : 'tidak diketahui'
  const to = after ? formatDate(after) : 'tidak diketahui'
  const renewed = before && after && after.getTime() > before.getTime()
  return `${renewed ? '✅ Domain diperpanjang' : '🔄 Tanggal kedaluwarsa berubah'} — ${appName}\n\n` +
    `Domain: ${domain}\nSebelumnya: ${from}\nSekarang: ${to}`
}
