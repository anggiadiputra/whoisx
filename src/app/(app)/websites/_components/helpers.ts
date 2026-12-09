import { Server, Cloud, Link2 } from 'lucide-react'
import type { ComboboxOption } from '@/components/search-combobox'
import { websiteAddress } from '@/lib/subdomain'
import type { Domain, ServerSummary, Website } from './types'

/** Where a site runs: its own server, else its domain's server */
export function hostingOf(website: Website): { server: ServerSummary | null; inherited: boolean } {
  if (website.server) return { server: website.server, inherited: false }
  return { server: website.domain?.server ?? null, inherited: true }
}

export const serverTypeLabel = (type: ServerSummary['serverType']) => (type === 'VPS' ? 'VPS' : 'Hosting')

/** Server picker: "follow the domain" first, then every server */
export function serverOptionsFor(
  domainId: string,
  domains: Domain[],
  servers: ServerSummary[]
): ComboboxOption[] {
  const domainServer = domains.find(d => d.id === domainId)?.server
  return [
    {
      id: '',
      label: 'Ikut server domain',
      hint: domainServer
        ? `${domainServer.serverName} · ${serverTypeLabel(domainServer.serverType)}`
        : domainId ? 'Domain ini belum dipasang ke server' : 'Pilih domain dulu',
      icon: Link2
    },
    ...servers.map(server => ({
      id: server.id,
      label: server.serverName,
      hint: [serverTypeLabel(server.serverType), server.provider, server.ipAddress].filter(Boolean).join(' · '),
      icon: server.serverType === 'VPS' ? Server : Cloud
    }))
  ]
}

/** Website status badge */
export function getStatusBadge(status: string) {
  switch (status) {
    case 'ACTIVE':
      return { status: 'active', color: 'bg-green-500', text: 'Aktif' }
    case 'INACTIVE':
      return { status: 'inactive', color: 'bg-gray-500', text: 'Nonaktif' }
    case 'MAINTENANCE':
      return { status: 'maintenance', color: 'bg-yellow-500', text: 'Pemeliharaan' }
    case 'DEVELOPMENT':
      return { status: 'development', color: 'bg-blue-500', text: 'Pengembangan' }
    case 'SUSPENDED':
      return { status: 'suspended', color: 'bg-red-500', text: 'Ditangguhkan' }
    default:
      return { status: 'unknown', color: 'bg-gray-400', text: 'Tidak diketahui' }
  }
}

/** Search (name, address, CMS, server name) plus status filter */
export function filterWebsites(websites: Website[], searchTerm: string, filterStatus: string): Website[] {
  return websites.filter(website => {
    const matchesSearch = website.siteName.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
                         websiteAddress(website.subdomain, website.domain.domain).includes(searchTerm.trim().toLowerCase()) ||
                         (website.cms && website.cms.toLowerCase().includes(searchTerm.trim().toLowerCase())) ||
                         (hostingOf(website).server?.serverName.toLowerCase().includes(searchTerm.trim().toLowerCase()) ?? false)

    const matchesFilter = filterStatus === 'all' || website.status === filterStatus

    return matchesSearch && matchesFilter
  })
}
