'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Plus, Eye, Edit, Trash2, Globe, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { useApiQuery, useRefreshApiData } from '@/hooks/use-api-query'
import { useConfirm } from '@/components/confirm-dialog'
import { PageSkeleton } from '@/components/page-skeleton'
import { PageHeader } from '@/components/page-header'
import type { ManageAction } from '@/components/manage-menu'
import {
  EMPTY_EDIT_SERVER,
  EMPTY_STATS,
  type AvailableDomain,
  type DomainsResponse,
  type EditServerForm,
  type ServerData,
  type ServerStats,
} from './_components/types'
import { AddServerDialog } from './_components/add-server-dialog'
import { EditServerDialog } from './_components/edit-server-dialog'
import { ServerDetailDialog } from './_components/server-detail-dialog'
import { ServerDomainsDialog } from './_components/server-domains-dialog'
import { ServerStatsCards } from './_components/server-stats-cards'
import { ServerFilters } from './_components/server-filters'
import { ServerTable } from './_components/server-table'
import { ServerCardList } from './_components/server-card-list'

export default function ServersPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { toast } = useToast()

  // Cached server list; refreshed after mutations via fetchServers
  const serversQuery = useApiQuery<{ servers: ServerData[]; stats: ServerStats }>('/api/servers', status === 'authenticated')
  const servers = useMemo(() => serversQuery.data?.servers ?? [], [serversQuery.data])
  const stats = serversQuery.data?.stats ?? EMPTY_STATS
  const loading = serversQuery.isPending && status === 'authenticated'
  const fetchServers = useRefreshApiData()
  const confirm = useConfirm()
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set())

  // Domain selection states
  const [availableDomains, setAvailableDomains] = useState<AvailableDomain[]>([])
  const [selectedDomainsForEdit, setSelectedDomainsForEdit] = useState<string[]>([])
  const [loadingDomains, setLoadingDomains] = useState(false)

  // Add Server Modal State
  const [showAddModal, setShowAddModal] = useState(false)

  // View Server Modal State
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedServer, setSelectedServer] = useState<ServerData | null>(null)

  // Domains Modal State
  const [showDomainsModal, setShowDomainsModal] = useState(false)
  const [selectedServerForDomains, setSelectedServerForDomains] = useState<ServerData | null>(null)

  // Edit Server Modal State
  const [showEditModal, setShowEditModal] = useState(false)
  const [editServer, setEditServer] = useState<EditServerForm>(EMPTY_EDIT_SERVER)

  // User permissions
  const userRole = session?.user?.role
  const canManageServers = userRole === 'ADMIN' || userRole === 'STAFF'

  // Fetch available domains (unassigned domains)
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
        // Filter domains that are not assigned to any server
        const unassignedDomains = data.domains
          .filter((domain) => !domain.server)
          .map((domain) => ({
            id: domain.id,
            domain: domain.domain
          }))
        setAvailableDomains(unassignedDomains)
      }
    } catch (error) {
      console.error('Error fetching available domains:', error)
      toast({
        title: "Gagal",
        description: "Daftar domain nggak bisa dimuat. Coba lagi, ya.",
        variant: "destructive",
      })
    } finally {
      setLoadingDomains(false)
    }
  }, [toast])

  // Initial data fetch and event listeners
  useEffect(() => {
    // Event listeners for server updates/deletes
    const handleServerUpdate = () => {
      fetchServers()
    }

    const handleServerDelete = () => {
      fetchServers()
    }

    window.addEventListener('serverUpdated', handleServerUpdate)
    window.addEventListener('serverDeleted', handleServerDelete)

    return () => {
      window.removeEventListener('serverUpdated', handleServerUpdate)
      window.removeEventListener('serverDeleted', handleServerDelete)
    }
  }, [fetchServers])

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, filterType, filterStatus])

  // Early returns after all hooks
  if (status === 'loading' || loading) {
    return <PageSkeleton />
  }

  if (status === 'unauthenticated') {
    router.push('/auth/signin')
    return null
  }

  // Filter servers based on search and filters
  const filteredServers = servers.filter(server => {
    const matchesSearch =
      server.serverName.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      server.provider.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      server.ipAddress?.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      server.notes?.toLowerCase().includes(searchTerm.trim().toLowerCase())

    const matchesType = filterType === 'all' || server.serverType === filterType.toUpperCase()
    const matchesStatus = filterStatus === 'all' || server.status === filterStatus.toUpperCase()

    return matchesSearch && matchesType && matchesStatus
  })

  // Pagination logic
  const totalPages = Math.ceil(filteredServers.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedServers = filteredServers.slice(startIndex, endIndex)

  // Toggle password visibility
  const togglePasswordVisibility = (serverId: string) => {
    setVisiblePasswords(prev => {
      const newSet = new Set(prev)
      if (newSet.has(serverId)) {
        newSet.delete(serverId)
      } else {
        newSet.add(serverId)
      }
      return newSet
    })
  }

  // Copy password to clipboard
  const copyPassword = async (password: string, serverName: string) => {
    try {
      await navigator.clipboard.writeText(password)
      toast({
        title: "Tersalin",
        description: `Kata sandi ${serverName} sudah disalin`,
        variant: "default",
      })
    } catch (error) {
      console.error('Failed to copy password:', error)
      toast({
        title: "Gagal menyalin",
        description: "Kata sandi nggak bisa disalin. Coba lagi, ya.",
        variant: "destructive",
      })
    }
  }

  const passwordControls = {
    visiblePasswords,
    onTogglePassword: togglePasswordVisibility,
    onCopyPassword: copyPassword,
  }

  // View server details
  const handleViewServer = (server: ServerData) => {
    setSelectedServer(server)
    setShowViewModal(true)
  }

  // Show domains modal
  const handleShowDomains = (server: ServerData) => {
    setSelectedServerForDomains(server)
    setShowDomainsModal(true)
  }

  // Edit server
  const handleEditServer = (server: ServerData) => {
    setEditServer({
      id: server.id,
      serverName: server.serverName,
      provider: server.provider,
      serverType: server.serverType,
      status: server.status,
      createdDate: server.createdDate ? server.createdDate.split('T')[0] : '',
      expiryDate: server.expiryDate ? server.expiryDate.split('T')[0] : '',
      ipAddress: server.ipAddress || '',
      username: server.username || '',
      password: server.password || '',
      notes: server.notes || ''
    })

    // Set currently assigned domains
    const currentlyAssignedDomains = server.domains?.map(d => d.id) || []
    setSelectedDomainsForEdit(currentlyAssignedDomains)

    // Fetch available domains and show modal
    fetchAvailableDomains().then(() => {
      setShowEditModal(true)
    })
  }

  // Handle show add server modal
  const handleShowAddModal = () => {
    fetchAvailableDomains().then(() => {
      setShowAddModal(true)
    })
  }

  // Handle delete server
  const handleDeleteServer = async (serverId: string, serverName: string) => {
    const confirmed = await confirm({
      title: 'Hapus server?',
      description: `"${serverName}" akan dihapus permanen dan domainnya dilepas dari server ini. Tindakan ini nggak bisa dibatalkan.`,
    })
    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(`/api/servers/${serverId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Beres!",
          description: `Server "${serverName}" sudah dihapus`,
          variant: "default",
        })

        fetchServers() // Refresh data
      } else {
        toast({
          title: "Gagal",
          description: result.error || 'Server gagal dihapus',
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('❌ Error deleting server:', error)
      toast({
        title: "Gagal",
        description: "Server gagal dihapus",
        variant: "destructive",
      })
    }
  }

  // Actions behind each row's "Manage" button
  const serverActions = (server: ServerData): ManageAction[] => [
    { label: 'Lihat detail', icon: Eye, onSelect: () => handleViewServer(server) },
    { label: 'Lihat domain', icon: Globe, onSelect: () => handleShowDomains(server) },
    ...(canManageServers ? [{ label: 'Ubah', icon: Edit, onSelect: () => handleEditServer(server) }] : []),
    ...(userRole === 'ADMIN' ? [{ label: 'Hapus', icon: Trash2, onSelect: () => handleDeleteServer(server.id, server.serverName), destructive: true }] : []),
  ]

  return (
    <div>
      <div className="w-full">
        <div className="space-y-8">
          {/* Header */}
          <PageHeader
            title="Server"
            description="Kelola server hosting dan VPS kamu"
            actions={
              <>
                <Button variant="outline" onClick={fetchServers} disabled={serversQuery.isFetching} aria-label="Muat ulang" className="w-12 px-0 sm:w-auto sm:px-5">
                  <RefreshCw className={`w-4 h-4 sm:mr-2 ${serversQuery.isFetching ? 'animate-spin' : ''}`} />
                  <span className="sr-only sm:not-sr-only">Muat ulang</span>
                </Button>
                {canManageServers && (
                  <Button onClick={handleShowAddModal}>
                    <Plus className="w-4 h-4 mr-2" />
                    Tambah server
                  </Button>
                )}
              </>
            }
          />

          {canManageServers && (
            <AddServerDialog
              open={showAddModal}
              onOpenChange={setShowAddModal}
              availableDomains={availableDomains}
              loadingDomains={loadingDomains}
              onCreated={fetchServers}
            />
          )}

          {/* Stats Cards */}
          <ServerStatsCards stats={stats} />

          {/* Filters and Search */}
          <ServerFilters
            searchTerm={searchTerm}
            onSearchTermChange={setSearchTerm}
            filterType={filterType}
            onFilterTypeChange={setFilterType}
            filterStatus={filterStatus}
            onFilterStatusChange={setFilterStatus}
          />

          {/* Server Table - Desktop */}
          <ServerTable
            servers={paginatedServers}
            totalItems={filteredServers.length}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={itemsPerPage}
            onPageChange={setCurrentPage}
            canManageServers={canManageServers}
            onAddServer={handleShowAddModal}
            onShowDomains={handleShowDomains}
            getActions={serverActions}
            {...passwordControls}
          />

          {/* Server Cards - Mobile */}
          <ServerCardList
            servers={paginatedServers}
            totalItems={filteredServers.length}
            currentPage={currentPage}
            totalPages={totalPages}
            setCurrentPage={setCurrentPage}
            canManageServers={canManageServers}
            onAddServer={handleShowAddModal}
            onShowDomains={handleShowDomains}
            getActions={serverActions}
            {...passwordControls}
          />
        </div>
      </div>

      {/* View Server Details Modal */}
      <ServerDetailDialog
        open={showViewModal}
        onOpenChange={setShowViewModal}
        server={selectedServer}
        {...passwordControls}
      />

      {/* Edit Server Modal */}
      <EditServerDialog
        open={showEditModal}
        onOpenChange={setShowEditModal}
        editServer={editServer}
        setEditServer={setEditServer}
        selectedDomains={selectedDomainsForEdit}
        setSelectedDomains={setSelectedDomainsForEdit}
        servers={servers}
        availableDomains={availableDomains}
        loadingDomains={loadingDomains}
        onUpdated={fetchServers}
      />

      {/* Domains Modal */}
      <ServerDomainsDialog
        open={showDomainsModal}
        onOpenChange={setShowDomainsModal}
        server={selectedServerForDomains}
      />
    </div>
  )
}
