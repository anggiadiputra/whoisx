import { Cloud, Server } from 'lucide-react'

export function getServerTypeIcon(type: string) {
  switch (type) {
    case 'HOSTING':
      return Cloud
    case 'VPS':
      return Server
    default:
      return Server
  }
}

// Status label and color, with expiry taking over for active servers
export function getServerStatus(status: string, daysToExpiry?: number | null) {
  if (status === 'EXPIRED' || (daysToExpiry !== null && daysToExpiry !== undefined && daysToExpiry < 0)) {
    return { status: 'expired', color: 'bg-red-600', text: 'Kedaluwarsa' }
  }

  if (status === 'SUSPENDED') {
    return { status: 'suspended', color: 'bg-orange-600', text: 'Ditangguhkan' }
  }

  if (status === 'MAINTENANCE') {
    return { status: 'maintenance', color: 'bg-yellow-600', text: 'Pemeliharaan' }
  }

  if (status === 'CANCELLED') {
    return { status: 'cancelled', color: 'bg-gray-600', text: 'Dibatalkan' }
  }

  // Check expiry for active servers
  if (status === 'ACTIVE' && daysToExpiry !== null && daysToExpiry !== undefined) {
    if (daysToExpiry <= 1) {
      return { status: 'critical', color: 'bg-red-500', text: 'Segera kedaluwarsa' }
    }
    if (daysToExpiry <= 7) {
      return { status: 'warning', color: 'bg-orange-500', text: 'Perlu diperpanjang' }
    }
    if (daysToExpiry <= 30) {
      return { status: 'attention', color: 'bg-yellow-500', text: 'Akan kedaluwarsa' }
    }
  }

  return { status: 'active', color: 'bg-green-500', text: 'Aktif' }
}

// "3 hari lalu", "Hari ini", "Besok" or "12 hari lagi"
export function formatDaysToExpiry(daysToExpiry: number) {
  return daysToExpiry < 0
    ? `${Math.abs(daysToExpiry)} hari lalu`
    : daysToExpiry === 0 ? 'Hari ini' : daysToExpiry === 1 ? 'Besok' : `${daysToExpiry} hari lagi`
}

export function getDomainStatusClass(status: string) {
  return status === 'ACTIVE' ? 'bg-mint text-on-mint' :
    status === 'EXPIRED' ? 'bg-rose text-st-no' :
    status === 'SUSPENDED' ? 'bg-butter text-st-wait' :
    'bg-cream text-ink'
}
