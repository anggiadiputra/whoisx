'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { PageSkeleton } from '@/components/page-skeleton'
import { PageHeader } from '@/components/page-header'
import { WhoisDetailModal } from '@/components/whois-detail-modal'
import { AssignDomainModal } from '@/components/assign-domain-modal'
import type { ManageAction } from '@/components/manage-menu'
import { DomainBulkActions } from '@/components/domain-bulk-actions'
import { useDebounce } from '@/hooks/use-debounce'
import { useRefreshApiData } from '@/hooks/use-api-query'
import { useConfirm } from '@/components/confirm-dialog'
import { usePagedDomainList } from '@/components/domain-list/use-paged-domain-list'
import { useDomainEventsRefresh } from '@/components/domain-list/use-domain-events-refresh'
import type { DomainListItem } from '@/components/domain-list/types'
import { Plus, RefreshCw, Eye, Edit, Link, Trash2 } from 'lucide-react'
import { DomainStatsCards } from './_components/domain-stats-cards'
import { DomainFilters } from './_components/domain-filters'
import { DomainsTable } from './_components/domains-table'
import { DomainsMobileList } from './_components/domains-mobile-list'
import { AddDomainDialog } from './_components/add-domain-dialog'
import { EditDomainDialog } from './_components/edit-domain-dialog'
import { expiryWindowFor, type ExpiryFilter } from './_components/expiry-filter'
import type { DomainListViewProps } from './_components/types'

export default function DomainsPage() {
  const { data: session, status } = useSession()
  const { toast } = useToast()
  const fetchDomains = useRefreshApiData()
  const confirm = useConfirm()

  const [searchTerm, setSearchTerm] = useState('')
  const [filterExpiring, setFilterExpiring] = useState<ExpiryFilter | null>(null)
  const [showAddDomain, setShowAddDomain] = useState(false)
  const [showEditDomain, setShowEditDomain] = useState(false)
  const [selectedDomainForEdit, setSelectedDomainForEdit] = useState<DomainListItem | null>(null)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [selectedDomainForAssign, setSelectedDomainForAssign] = useState<DomainListItem | null>(null)
  const [whoisDomain, setWhoisDomain] = useState<DomainListItem | null>(null)

  // Debounced search term for better performance
  const debouncedSearchTerm = useDebounce(searchTerm, 300)
  const expiryWindow = useMemo(() => expiryWindowFor(filterExpiring), [filterExpiring])

  // One page of domains, filtered and paginated by the API (cache shared with the dashboard)
  const list = usePagedDomainList({
    search: debouncedSearchTerm,
    expiryWindow,
    enabled: status === 'authenticated',
  })
  const { selection } = list

  // User permissions
  const userRole = session?.user?.role
  const canManageDomains = userRole === 'ADMIN' || userRole === 'STAFF'

  // Open the add dialog when arriving from the dashboard's "Add Domain" button
  useEffect(() => {
    if (canManageDomains && new URLSearchParams(window.location.search).get('add') === '1') {
      setShowAddDomain(true)
      window.history.replaceState(null, '', '/domains')
    }
  }, [canManageDomains])

  // Listen for domain updates and deletions from the WHOIS modal
  useDomainEventsRefresh(status === 'authenticated', fetchDomains)

  // Early returns after all hooks
  if (status === 'loading' || list.loading) {
    return <PageSkeleton />
  }

  if (status === 'unauthenticated') {
    return (
      <div>
        <div className="w-full">
          <Card className="max-w-md mx-auto mt-20">
            <CardHeader>
              <CardTitle className="text-center">Perlu masuk dulu</CardTitle>
              <CardDescription className="text-center">
                Masuk dulu untuk membuka halaman domain
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    )
  }

  // Handle assign domain
  const handleAssignDomain = (domain: DomainListItem) => {
    setSelectedDomainForAssign(domain)
    setShowAssignModal(true)
  }

  // Handle edit domain
  const handleEditDomain = (domain: DomainListItem) => {
    setSelectedDomainForEdit(domain)
    setShowEditDomain(true)
  }

  // Handle delete domain
  const handleDeleteDomain = async (domain: DomainListItem) => {
    const confirmed = await confirm({
      title: 'Hapus domain?',
      description: `"${domain.domain}" dan semua website yang terhubung akan dihapus permanen. Tindakan ini nggak bisa dibatalkan.`,
    })
    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(`/api/domains/${domain.id}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Beres!",
          description: `Domain "${domain.domain}" berhasil dihapus`,
        })
        fetchDomains()
      } else {
        toast({
          title: "Gagal",
          description: result.error || 'Domain gagal dihapus',
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('❌ Error deleting domain:', error)
      toast({
        title: "Gagal",
        description: "Domain gagal dihapus",
        variant: "destructive",
      })
    }
  }

  // Actions behind each row's "Manage" button
  const domainActions = (domain: DomainListItem): ManageAction[] => [
    { label: 'Lihat WHOIS', icon: Eye, onSelect: () => setWhoisDomain(domain) },
    ...(canManageDomains ? [
      { label: 'Ubah', icon: Edit, onSelect: () => handleEditDomain(domain) },
      { label: 'Pasang ke server', icon: Link, onSelect: () => handleAssignDomain(domain) },
      { label: 'Hapus', icon: Trash2, onSelect: () => handleDeleteDomain(domain), destructive: true },
    ] : []),
  ]

  // Desktop table and mobile cards show the same page
  const listViewProps: DomainListViewProps = {
    domains: list.domains,
    canManageDomains,
    selection,
    actionsFor: domainActions,
    onAddFirst: () => setShowAddDomain(true),
    pagination: {
      currentPage: list.currentPage,
      totalPages: list.totalPages,
      totalItems: list.total,
      pageSize: list.pageSize,
      onPageChange: list.setCurrentPage,
    },
  }

  return (
    <div>
      <div className="w-full">
        {/* Page Header */}
        <PageHeader className="mb-8"
          title="Domain"
          description="Pantau dan kelola semua domain kamu"
          actions={
            <>
              <Button variant="outline" onClick={fetchDomains} disabled={list.fetching} aria-label="Muat ulang" className="w-12 px-0 sm:w-auto sm:px-5">
                <RefreshCw className={`w-4 h-4 sm:mr-2 ${list.fetching ? 'animate-spin' : ''}`} />
                <span className="sr-only sm:not-sr-only">Muat ulang</span>
              </Button>
              {canManageDomains && (
                <Button onClick={() => setShowAddDomain(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Tambah domain
                </Button>
              )}
            </>
          }
        />

        {canManageDomains && (
          <AddDomainDialog open={showAddDomain} onOpenChange={setShowAddDomain} onAdded={fetchDomains} />
        )}

        {/* Edit Domain Modal */}
        {canManageDomains && (
          <EditDomainDialog
            domain={selectedDomainForEdit}
            open={showEditDomain}
            onOpenChange={setShowEditDomain}
            onSaved={fetchDomains}
          />
        )}

        {/* Stats Cards */}
        <DomainStatsCards stats={list.stats} />

        {/* Search and Filter */}
        <DomainFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          filterExpiring={filterExpiring}
          onFilterChange={setFilterExpiring}
        />

        {canManageDomains && selection.selected.length > 0 && (
          <div className="mb-6">
            <DomainBulkActions
              selected={selection.selected}
              onClear={selection.clear}
              totalMatching={list.total}
              onSelectAllMatching={selection.selectAllMatching}
            />
          </div>
        )}

        <DomainsTable {...listViewProps} />
        <DomainsMobileList {...listViewProps} />
      </div>

      {/* WHOIS details for the row picked in its Manage menu */}
      {whoisDomain && (
        <WhoisDetailModal
          key={whoisDomain.id}
          domainId={whoisDomain.id}
          domainName={whoisDomain.domain}
          open
          onOpenChange={(open) => { if (!open) setWhoisDomain(null) }}
        />
      )}

      {/* Assign Domain Modal */}
      <AssignDomainModal
        domain={selectedDomainForAssign}
        isOpen={showAssignModal}
        onClose={() => {
          setShowAssignModal(false)
          setSelectedDomainForAssign(null)
        }}
        onSuccess={fetchDomains}
      />
    </div>
  )
}
