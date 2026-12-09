export type ServerType = 'HOSTING' | 'VPS'
export type ServerStatus = 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'MAINTENANCE' | 'CANCELLED'

export interface ServerDomain {
  id: string
  domain: string
  status: string
  expiryDate?: string | null
}

// One server as returned by GET /api/servers (dates arrive as ISO strings; password only for managers)
export interface ServerData {
  id: string
  serverName: string
  provider: string
  serverType: ServerType
  status: ServerStatus
  ipAddress?: string | null
  createdDate?: string | null
  expiryDate?: string | null
  daysToExpiry?: number | null
  username?: string | null
  password?: string | null
  notes?: string | null
  isMonitored: boolean
  uptimePercent?: string | number | null
  lastDowntime?: string | null
  lastChecked?: string | null
  createdAt: string
  updatedAt: string
  domainCount?: number
  domains?: ServerDomain[]
}

export interface ServerStats {
  total: number
  active: number
  expired: number
  expiring7: number
  expiring30: number
  hosting: number
  vps: number
}

export const EMPTY_STATS: ServerStats = {
  total: 0,
  active: 0,
  expired: 0,
  expiring7: 0,
  expiring30: 0,
  hosting: 0,
  vps: 0
}

// Domain that can still be attached to a server
export interface AvailableDomain {
  id: string
  domain: string
}

// The slice of GET /api/domains this page reads
export interface DomainsResponse {
  success: boolean
  domains: Array<{
    id: string
    domain: string
    server: { id: string } | null
  }>
}

export interface NewServerForm {
  serverName: string
  provider: string
  serverType: ServerType
  status: ServerStatus
  createdDate: string
  expiryDate: string
  ipAddress: string
  username: string
  notes: string
}

export const EMPTY_NEW_SERVER: NewServerForm = {
  serverName: '',
  provider: '',
  serverType: 'HOSTING',
  status: 'ACTIVE',
  createdDate: '',
  expiryDate: '',
  ipAddress: '',
  username: '',
  notes: ''
}

export interface EditServerForm {
  id: string
  serverName: string
  provider: string
  serverType: ServerType
  status: ServerStatus
  createdDate: string
  expiryDate: string
  ipAddress: string
  username: string
  password: string
  notes: string
}

export const EMPTY_EDIT_SERVER: EditServerForm = {
  id: '',
  serverName: '',
  provider: '',
  serverType: 'HOSTING',
  status: 'ACTIVE',
  createdDate: '',
  expiryDate: '',
  ipAddress: '',
  username: '',
  password: '',
  notes: ''
}

// Shared by the table, the mobile cards and the detail dialog
export interface PasswordControls {
  visiblePasswords: Set<string>
  onTogglePassword: (serverId: string) => void
  onCopyPassword: (password: string, serverName: string) => void
}
