// Shapes used by the websites page. Server/domain fields follow `websiteInclude`
// in src/lib/website-server.ts, which the websites API returns with each site.

export interface ServerSummary {
  id: string
  serverName: string
  serverType: 'HOSTING' | 'VPS'
  provider: string
  ipAddress?: string | null
}

export interface Domain {
  id: string
  domain: string
  expiryDate?: string
  status: string
  server?: ServerSummary | null
}

export interface Website {
  id: string
  siteName: string
  domainId: string
  subdomain: string
  username?: string
  password?: string
  cms?: string
  description?: string
  notes?: string
  status: string
  isLive: boolean
  createdAt: string
  updatedAt: string
  domain: Domain
  serverId?: string | null
  server?: ServerSummary | null
}

export interface WebsiteStats {
  total: number
  active: number
  inactive: number
  maintenance: number
  development: number
  suspended: number
  live: number
  offline: number
}

export interface NewWebsite {
  siteName: string
  domainId: string
  subdomain: string
  /** "" follows the domain's server */
  serverId: string
  username: string
  password: string
  cms: string
  description: string
  notes: string
  status: string
  isLive: boolean
}

export interface EditWebsite extends NewWebsite {
  id: string
}

/** Sets one field of the add/edit form */
export type WebsiteFieldSetter = <K extends keyof NewWebsite>(key: K, value: NewWebsite[K]) => void

/** GET /api/websites */
export interface WebsitesResponse {
  websites: Website[]
  stats: WebsiteStats
}

/** GET /api/domains (only the fields this page reads) */
export interface DomainsResponse {
  success: boolean
  domains: Domain[]
}

/** GET /api/servers (only the fields this page reads) */
export interface ServersResponse {
  success: boolean
  servers: ServerSummary[]
}

/** POST/PUT/DELETE /api/websites responses */
export interface WebsiteMutationResponse {
  success?: boolean
  error?: string
}

export const EMPTY_STATS: WebsiteStats = {
  total: 0,
  active: 0,
  inactive: 0,
  maintenance: 0,
  development: 0,
  suspended: 0,
  live: 0,
  offline: 0
}

export const EMPTY_NEW_WEBSITE: NewWebsite = {
  siteName: '',
  domainId: '',
  subdomain: '',
  serverId: '',
  username: '',
  password: '',
  cms: 'none',
  description: '',
  notes: '',
  status: 'ACTIVE',
  isLive: true
}

export const EMPTY_EDIT_WEBSITE: EditWebsite = {
  id: '',
  ...EMPTY_NEW_WEBSITE
}
