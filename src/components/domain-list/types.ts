// One row of GET /api/domains?page=… as the Domains page and the dashboard read it (dates arrive as ISO strings)
export interface DomainListServer {
  id: string
  serverName: string
  provider: string
  serverType: string
  status: string
}

export interface DomainListItem {
  id: string
  domain: string
  registrar: string | null
  realRegistrarName?: string | null
  createdDate: string | null
  expiryDate: string | null
  daysToExpiry: number | null
  status: string
  renewalPrice: number | null
  notes: string | null
  lastChecked: string | null
  createdAt: string
  updatedAt: string
  // null when the domain is not on a server
  server?: DomainListServer | null
}
