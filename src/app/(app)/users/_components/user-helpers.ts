// Pure display helpers shared by the users table, mobile cards and detail dialog

export interface Badge {
  status: string
  color: string
  text: string
}

export function getRoleBadge(role: string): Badge {
  switch (role) {
    case 'ADMIN':
      return { status: 'admin', color: 'bg-purple-500', text: 'Admin' }
    case 'STAFF':
      return { status: 'staff', color: 'bg-blue-500', text: 'Staf' }
    case 'FINANCE':
      return { status: 'finance', color: 'bg-green-500', text: 'Keuangan' }
    default:
      return { status: 'unknown', color: 'bg-gray-400', text: 'Tidak diketahui' }
  }
}

export function getStatusBadge(status: string): Badge {
  switch (status) {
    case 'ACTIVE':
      return { status: 'active', color: 'bg-green-500', text: 'Aktif' }
    case 'INACTIVE':
      return { status: 'inactive', color: 'bg-gray-500', text: 'Nonaktif' }
    case 'SUSPENDED':
      return { status: 'suspended', color: 'bg-red-500', text: 'Ditangguhkan' }
    default:
      return { status: 'unknown', color: 'bg-gray-400', text: 'Tidak diketahui' }
  }
}

export function formatDate(dateString: string | null): string {
  if (!dateString) return 'Belum pernah'
  return new Date(dateString).toLocaleDateString('id-ID')
}

// Message to show for a caught error; empty when there is none so callers can fall back
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : ''
}
