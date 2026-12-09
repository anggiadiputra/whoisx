'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Session } from 'next-auth'
import { useToast } from '@/hooks/use-toast'
import type { Domain, DomainsResponse, ServerSummary, ServersResponse } from './types'

/**
 * Domains and servers the add/edit forms can pick from. Loaded once a session
 * exists; call `fetchAvailableDomains` / `fetchAvailableServers` to reload.
 */
export function useWebsiteOptions(session: Session | null) {
  const { toast } = useToast()

  // Domain selection states
  const [availableDomains, setAvailableDomains] = useState<Domain[]>([])
  const [loadingDomains, setLoadingDomains] = useState(false)
  const [availableServers, setAvailableServers] = useState<ServerSummary[]>([])

  // Fetch available domains
  const fetchAvailableDomains = useCallback(async () => {
    try {
      setLoadingDomains(true)
      const response = await fetch('/api/domains', {
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Failed to fetch domains')
      }

      const data: DomainsResponse = await response.json()
      if (data.success) {
        // Every domain is offered: one domain can hold several websites on different subdomains
        setAvailableDomains(data.domains.map((domain) => ({
          id: domain.id,
          domain: domain.domain,
          expiryDate: domain.expiryDate,
          status: domain.status,
          server: domain.server ?? null
        })))
      }
    } catch (error) {
      console.error('Error fetching available domains:', error)
      toast({
        title: "Gagal",
        description: "Daftar domain nggak bisa dimuat. Coba lagi, ya.",
      })
    } finally {
      setLoadingDomains(false)
    }
  }, [toast])

  // Servers a website can be placed on
  const fetchAvailableServers = useCallback(async () => {
    try {
      const response = await fetch('/api/servers', { credentials: 'include' })
      if (!response.ok) throw new Error('Failed to fetch servers')
      const data: ServersResponse = await response.json()
      if (data.success) {
        setAvailableServers(data.servers.map((server) => ({
          id: server.id,
          serverName: server.serverName,
          serverType: server.serverType,
          provider: server.provider,
          ipAddress: server.ipAddress
        })))
      }
    } catch (error) {
      console.error('Error fetching servers:', error)
      toast({
        title: "Gagal",
        description: "Daftar server nggak bisa dimuat. Coba lagi, ya.",
      })
    }
  }, [toast])

  // Initial data fetch
  useEffect(() => {
    if (session) {
      fetchAvailableDomains()
      fetchAvailableServers()
    }
  }, [session, fetchAvailableDomains, fetchAvailableServers])

  return { availableDomains, availableServers, loadingDomains, fetchAvailableDomains, fetchAvailableServers }
}
