// Expiry helpers shared by the Domains page and the dashboard's domain list

// Domain is active while its registration has not expired
export function getExpiryStatus(daysToExpiry?: number | null) {
  if (daysToExpiry === undefined || daysToExpiry === null || daysToExpiry < 0) return { status: 'inactive', color: 'bg-red-600', text: 'Nonaktif' }
  return { status: 'active', color: 'bg-green-600', text: 'Aktif' }
}

// Second line under the expiry date
export function describeDaysLeft(days?: number | null) {
  if (days === undefined || days === null) return null
  if (days < 0) return `Kedaluwarsa ${Math.abs(days)} hari lalu`
  if (days === 0) return 'Kedaluwarsa hari ini'
  return `${days} hari lagi`
}

export function daysLeftColor(days?: number | null) {
  if (days === undefined || days === null) return 'text-muted'
  if (days <= 1) return 'text-st-no'
  if (days <= 7) return 'text-on-peach'
  if (days <= 30) return 'text-st-wait'
  return 'text-muted'
}
