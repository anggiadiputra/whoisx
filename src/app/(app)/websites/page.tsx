'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/use-toast'
import { useApiQuery, useRefreshApiData } from '@/hooks/use-api-query'
import { useConfirm } from '@/components/confirm-dialog'
import { PageSkeleton } from '@/components/page-skeleton'
import { PageHeader } from '@/components/page-header'
import { type ManageAction } from '@/components/manage-menu'
import { PaginationBar } from '@/components/pagination-bar'
import { Eye, Edit, Trash2, Plus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AddWebsiteDialog } from './_components/add-website-dialog'
import { EditWebsiteDialog } from './_components/edit-website-dialog'
import { WebsiteDetailDialog } from './_components/website-detail-dialog'
import { WebsitesTable } from './_components/websites-table'
import { WebsiteCardList } from './_components/website-card-list'
import { WebsiteStatsCards } from './_components/website-stats-cards'
import { WebsiteFilters } from './_components/website-filters'
import { filterWebsites } from './_components/helpers'
import { useWebsiteOptions } from './_components/use-website-options'
import {
  EMPTY_EDIT_WEBSITE,
  EMPTY_NEW_WEBSITE,
  EMPTY_STATS,
  type EditWebsite,
  type NewWebsite,
  type Website,
  type WebsiteFieldSetter,
  type WebsiteMutationResponse,
  type WebsitesResponse
} from './_components/types'

export default function WebsitesPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { toast } = useToast()

  // Cached website list; refreshed after mutations via fetchWebsites
  const websitesQuery = useApiQuery<WebsitesResponse>('/api/websites', status === 'authenticated')
  const websites = useMemo(() => websitesQuery.data?.websites ?? [], [websitesQuery.data])
  const stats = websitesQuery.data?.stats ?? EMPTY_STATS
  const loading = websitesQuery.isPending && status === 'authenticated'
  const fetchWebsites = useRefreshApiData()
  const confirm = useConfirm()
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)

  // Add Website Modal State
  const [showAddModal, setShowAddModal] = useState(false)
  const [addingWebsite, setAddingWebsite] = useState(false)
  const [newWebsite, setNewWebsite] = useState<NewWebsite>(EMPTY_NEW_WEBSITE)

  // Edit Website Modal State
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingWebsite, setEditingWebsite] = useState(false)
  const [editWebsite, setEditWebsite] = useState<EditWebsite>(EMPTY_EDIT_WEBSITE)

  // View Website Modal State
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedWebsite, setSelectedWebsite] = useState<Website | null>(null)

  // Check authentication and permissions
  useEffect(() => {
    if (status === 'loading') return

    if (!session) {
      router.push('/auth/signin')
      return
    }
  }, [session, status, router])

  // Domains and servers for the add/edit forms
  const {
    availableDomains,
    availableServers,
    loadingDomains,
    fetchAvailableDomains,
    fetchAvailableServers
  } = useWebsiteOptions(session)

  // User role and permissions
  const userRole = session?.user?.role
  const canManageWebsites = userRole === 'ADMIN' || userRole === 'STAFF'

  const setNewWebsiteField: WebsiteFieldSetter = (key, value) =>
    setNewWebsite(prev => ({ ...prev, [key]: value }))

  const setEditWebsiteField: WebsiteFieldSetter = (key, value) =>
    setEditWebsite(prev => ({ ...prev, [key]: value }))

  // Handle show add website modal
  const handleShowAddModal = () => {
    fetchAvailableDomains()
    fetchAvailableServers()
    setShowAddModal(true)
  }

  // Handle add website
  const handleAddWebsite = async () => {
    try {
      setAddingWebsite(true)

      // Basic validation
      if (!newWebsite.siteName.trim()) {
        toast({
          title: "Cek lagi, ya",
          description: "Nama situs wajib diisi",
          variant: "destructive",
        })
        return
      }

      if (!newWebsite.domainId) {
        toast({
          title: "Cek lagi, ya",
          description: "Pilih domain dulu, ya",
          variant: "destructive",
        })
        return
      }

      const response = await fetch('/api/websites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          ...newWebsite,
          cms: newWebsite.cms === 'none' ? null : newWebsite.cms
        })
      })

      const data: WebsiteMutationResponse = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Beres!",
          description: "Website sudah ditambahkan",
        })

        // Refresh websites list
        await fetchWebsites()

        // Reset form
        setNewWebsite(EMPTY_NEW_WEBSITE)

        setShowAddModal(false)
      } else {
        toast({
          title: "Gagal",
          description: data.error || "Website gagal ditambahkan",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error adding website:', error)
      toast({
        title: "Gagal",
        description: "Website gagal ditambahkan",
        variant: "destructive",
      })
    } finally {
      setAddingWebsite(false)
    }
  }

  // Handle edit website
  const handleEditWebsite = (website: Website) => {
    setEditWebsite({
      id: website.id,
      siteName: website.siteName,
      domainId: website.domainId,
      subdomain: website.subdomain || '',
      serverId: website.serverId || '',
      username: website.username || '',
      password: website.password || '',
      cms: website.cms || 'none',
      description: website.description || '',
      notes: website.notes || '',
      status: website.status,
      isLive: website.isLive
    })
    fetchAvailableDomains()
    fetchAvailableServers()
    setShowEditModal(true)
  }

  // Handle update website
  const handleUpdateWebsite = async () => {
    try {
      setEditingWebsite(true)

      const response = await fetch(`/api/websites/${editWebsite.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          siteName: editWebsite.siteName.trim(),
          domainId: editWebsite.domainId,
          subdomain: editWebsite.subdomain,
          serverId: editWebsite.serverId,
          username: editWebsite.username.trim() || null,
          password: editWebsite.password.trim() || null,
          cms: editWebsite.cms === 'none' ? null : (editWebsite.cms.trim() || null),
          description: editWebsite.description.trim() || null,
          notes: editWebsite.notes.trim() || null,
          status: editWebsite.status,
          isLive: editWebsite.isLive
        })
      })

      const data: WebsiteMutationResponse = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Beres!",
          description: "Website sudah diperbarui",
        })

        // Refresh websites list
        await fetchWebsites()

        // Reset form and close modal
        setEditWebsite(EMPTY_EDIT_WEBSITE)
        setShowEditModal(false)
      } else {
        toast({
          title: "Gagal",
          description: data.error || "Website gagal diperbarui",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error updating website:', error)
      toast({
        title: "Gagal",
        description: "Website gagal diperbarui",
        variant: "destructive",
      })
    } finally {
      setEditingWebsite(false)
    }
  }

  // Handle view website details
  const handleViewWebsite = (website: Website) => {
    setSelectedWebsite(website)
    setShowViewModal(true)
  }

  // Handle delete website
  const handleDeleteWebsite = async (website: Website) => {
    const confirmed = await confirm({
      title: 'Hapus website?',
      description: `"${website.siteName}" akan dihapus permanen. Tindakan ini nggak bisa dibatalkan.`,
    })
    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(`/api/websites/${website.id}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      const data: WebsiteMutationResponse = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Beres!",
          description: "Website sudah dihapus",
        })

        // Refresh websites list
        await fetchWebsites()
      } else {
        toast({
          title: "Gagal",
          description: data.error || "Website gagal dihapus",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error deleting website:', error)
      toast({
        title: "Gagal",
        description: "Website gagal dihapus",
        variant: "destructive",
      })
    }
  }

  // Actions behind each row's "Manage" button
  const websiteActions = (website: Website): ManageAction[] => [
    { label: 'Lihat detail', icon: Eye, onSelect: () => handleViewWebsite(website) },
    ...(canManageWebsites ? [{ label: 'Ubah', icon: Edit, onSelect: () => handleEditWebsite(website) }] : []),
    ...(userRole === 'ADMIN' ? [{ label: 'Hapus', icon: Trash2, onSelect: () => handleDeleteWebsite(website), destructive: true }] : []),
  ]

  // Filter websites
  const filteredWebsites = filterWebsites(websites, searchTerm, filterStatus)
  const hasFilters = Boolean(searchTerm) || filterStatus !== 'all'

  // Pagination
  const totalPages = Math.ceil(filteredWebsites.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedWebsites = filteredWebsites.slice(startIndex, endIndex)

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, filterStatus])

  if (status === 'loading' || loading) {
    return <PageSkeleton />
  }

  if (!session) {
    return null
  }

  return (
    <>
      <div className="w-full">
      {/* Header */}
      <PageHeader className="mb-8"
        title="Website"
        description="Kelola website kamu beserta detailnya"
        actions={
          <>
            <Button variant="outline" onClick={fetchWebsites} disabled={websitesQuery.isFetching} aria-label="Muat ulang" className="w-12 px-0 sm:w-auto sm:px-5">
              <RefreshCw className={`w-4 h-4 sm:mr-2 ${websitesQuery.isFetching ? 'animate-spin' : ''}`} />
              <span className="sr-only sm:not-sr-only">Muat ulang</span>
            </Button>
            {canManageWebsites && (
              <Button onClick={handleShowAddModal}>
                <Plus className="w-4 h-4 mr-2" />
                Tambah website
              </Button>
            )}
          </>
        }
      />

      {/* Stats Cards */}
      <WebsiteStatsCards stats={stats} />

      {/* Filters */}
      <WebsiteFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filterStatus={filterStatus}
        onFilterStatusChange={setFilterStatus}
      />

      {/* Websites Table - Desktop */}
      <WebsitesTable
        websites={paginatedWebsites}
        hasFilters={hasFilters}
        actionsFor={websiteActions}
      />

      {/* Websites Cards - Mobile */}
      <WebsiteCardList
        websites={paginatedWebsites}
        totalCount={filteredWebsites.length}
        hasFilters={hasFilters}
        canAdd={canManageWebsites}
        onAdd={handleShowAddModal}
        actionsFor={websiteActions}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {/* Pagination - Desktop */}
      <div className="hidden md:block mt-6">
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredWebsites.length}
          pageSize={itemsPerPage}
          onPageChange={setCurrentPage}
          itemLabel="website"
        />
      </div>

      {/* Add Website Modal */}
      <AddWebsiteDialog
        open={showAddModal}
        onOpenChange={setShowAddModal}
        form={newWebsite}
        onFieldChange={setNewWebsiteField}
        domains={availableDomains}
        servers={availableServers}
        loadingDomains={loadingDomains}
        submitting={addingWebsite}
        onSubmit={handleAddWebsite}
      />

      {/* Edit Website Modal */}
      <EditWebsiteDialog
        open={showEditModal}
        onOpenChange={setShowEditModal}
        form={editWebsite}
        onFieldChange={setEditWebsiteField}
        domains={availableDomains}
        servers={availableServers}
        submitting={editingWebsite}
        onSubmit={handleUpdateWebsite}
      />

      {/* View Website Modal */}
      <WebsiteDetailDialog
        website={selectedWebsite}
        open={showViewModal}
        onOpenChange={setShowViewModal}
      />
      </div>
    </>
  )
}
