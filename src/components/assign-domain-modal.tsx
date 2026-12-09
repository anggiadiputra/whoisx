'use client'

import { useState, useEffect, useCallback } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { Server, Loader2, Cloud, X, Unlink, Link } from 'lucide-react'

interface Domain {
  id: string
  domain: string
  server?: {
    id: string
    serverName: string
    provider: string
    serverType: string
    status: string
  } | null
}

interface ServerOption {
  id: string
  serverName: string
  provider: string
  serverType: 'HOSTING' | 'VPS'
  status: string
  domainCount?: number
}

interface AssignDomainModalProps {
  domain: Domain | null
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function AssignDomainModal({ domain, isOpen, onClose, onSuccess }: AssignDomainModalProps) {
  const { toast } = useToast()
  const [servers, setServers] = useState<ServerOption[]>([])
  const [selectedServerId, setSelectedServerId] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [fetchingServers, setFetchingServers] = useState(false)

  const fetchServers = useCallback(async () => {
    try {
      setFetchingServers(true)
      const response = await fetch('/api/servers', {
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Failed to fetch servers')
      }

      const data = await response.json()
      if (data.success) {
        // Only show active servers
        const activeServers = data.servers.filter((server: ServerOption) => 
          server.status === 'ACTIVE'
        )
        setServers(activeServers)
      }
    } catch (error) {
      console.error('Error fetching servers:', error)
      toast({
        title: "Gagal",
        description: "Server gagal dimuat",
        variant: "destructive",
      })
    } finally {
      setFetchingServers(false)
    }
  }, [toast])

  // Fetch servers when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchServers()
      // Pre-select current server if domain is already assigned
      if (domain?.server) {
        setSelectedServerId(domain.server.id)
      } else {
        setSelectedServerId('')
      }
    }
  }, [isOpen, domain, fetchServers])



  const handleAssign = async () => {
    if (!domain || !selectedServerId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/domains/${domain.id}/assign-server`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ serverId: selectedServerId })
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Beres!",
          description: data.message,
          variant: "default",
        })
        onSuccess()
        onClose()
      } else {
        throw new Error(data.error || 'Domain gagal dipasang ke server')
      }
    } catch (error) {
      console.error('Error assigning domain:', error)
      toast({
        title: "Gagal memasang",
        description: error instanceof Error ? error.message : "Domain gagal dipasang ke server",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUnassign = async () => {
    if (!domain) return

    try {
      setLoading(true)
      const response = await fetch(`/api/domains/${domain.id}/assign-server`, {
        method: 'DELETE',
        credentials: 'include'
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Beres!",
          description: data.message,
          variant: "default",
        })
        onSuccess()
        onClose()
      } else {
        throw new Error(data.error || 'Domain gagal dilepas dari server')
      }
    } catch (error) {
      console.error('Error unassigning domain:', error)
      toast({
        title: "Gagal melepas",
        description: error instanceof Error ? error.message : "Domain gagal dilepas dari server",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const selectedServer = servers.find(s => s.id === selectedServerId)

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pasang domain ke server</DialogTitle>
          <DialogDescription>
            Pasang &ldquo;{domain?.domain}&rdquo; ke server. Satu domain cuma bisa dipasang ke satu server.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Assignment */}
          {domain?.server && (
            <div className="p-3 bg-lilac rounded-2xl">
              <div className="text-sm font-medium text-violet-dark mb-1">Sekarang terpasang di:</div>
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-lilac rounded-lg flex items-center justify-center">
                  {domain.server.serverType === 'VPS' ? (
                    <Server className="w-3 h-3 text-violet" />
                  ) : (
                    <Cloud className="w-3 h-3 text-violet" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-medium text-violet-dark">{domain.server.serverName}</div>
                  <div className="text-xs text-violet-dark">{domain.server.provider}</div>
                </div>
              </div>
            </div>
          )}

          {/* Server Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Pilih server:</label>
            {fetchingServers ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="ml-2 text-sm text-muted">Memuat server…</span>
              </div>
            ) : (
              <Select value={selectedServerId} onValueChange={setSelectedServerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih server" />
                </SelectTrigger>
                <SelectContent>
                  {servers.map((server) => (
                    <SelectItem key={server.id} value={server.id}>
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 bg-cream rounded-lg flex items-center justify-center">
                          {server.serverType === 'VPS' ? (
                            <Server className="w-2 h-2 text-muted" />
                          ) : (
                            <Cloud className="w-2 h-2 text-muted" />
                          )}
                        </div>
                        <span>{server.serverName}</span>
                        <Badge variant="outline" className="text-xs">
                          {server.domainCount || 0} domain
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Selected Server Info */}
          {selectedServer && (
            <div className="p-3 bg-mint rounded-2xl">
              <div className="text-sm font-medium text-on-mint mb-1">Server dipilih:</div>
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-mint rounded-lg flex items-center justify-center">
                  {selectedServer.serverType === 'VPS' ? (
                    <Server className="w-3 h-3 text-on-mint" />
                  ) : (
                    <Cloud className="w-3 h-3 text-on-mint" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-medium text-on-mint">{selectedServer.serverName}</div>
                  <div className="text-xs text-on-mint">
                    {selectedServer.provider} • {selectedServer.domainCount || 0} domain
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between pt-4">
          <div>
            {domain?.server && (
              <Button
                variant="outline"
                onClick={handleUnassign}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Unlink className="w-4 h-4 mr-2" />
                )}
                Lepas dari server
              </Button>
            )}
          </div>
          
          <div className="flex space-x-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              <X className="w-4 h-4 mr-2" />
              Batal
            </Button>
            <Button
              onClick={handleAssign}
              disabled={loading || !selectedServerId || selectedServerId === domain?.server?.id}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Link className="w-4 h-4 mr-2" />
              )}
              Pasang
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
