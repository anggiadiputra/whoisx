'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/use-toast'
import { useDebounce } from '@/hooks/use-debounce'
import { useApiQuery, useRefreshApiData } from '@/hooks/use-api-query'
import { useConfirm } from '@/components/confirm-dialog'
import { PageSkeleton } from '@/components/page-skeleton'
import { PageHeader } from '@/components/page-header'
import type { ManageAction } from '@/components/manage-menu'
import { Button } from '@/components/ui/button'
import { Plus, Eye, Edit, Trash2, RefreshCw } from 'lucide-react'
import {
  EMPTY_EDIT_USER,
  EMPTY_NEW_USER,
  EMPTY_STATS,
  type EditUserForm,
  type NewUserForm,
  type User,
  type UserWriteResponse,
  type UsersResponse,
} from './_components/types'
import { errorMessage } from './_components/user-helpers'
import { UserStatsCards } from './_components/user-stats-cards'
import { UserFilters } from './_components/user-filters'
import { UsersTable } from './_components/users-table'
import { UsersMobileList } from './_components/users-mobile-list'
import { AddUserDialog } from './_components/add-user-dialog'
import { EditUserDialog } from './_components/edit-user-dialog'
import { ViewUserDialog } from './_components/view-user-dialog'

export default function UsersPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { toast } = useToast()

  // State
  const [searchTerm, setSearchTerm] = useState('')
  const [filterRole, setFilterRole] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const debouncedSearchTerm = useDebounce(searchTerm, 300)

  // Cached, server-filtered user list; previous results stay visible while filters change
  const usersUrl = useMemo(() => {
    const params = new URLSearchParams()
    if (filterRole) params.append('role', filterRole)
    if (filterStatus) params.append('status', filterStatus)
    if (debouncedSearchTerm) params.append('search', debouncedSearchTerm)
    return `/api/users?${params.toString()}`
  }, [filterRole, filterStatus, debouncedSearchTerm])
  const isAdmin = session?.user?.role === 'ADMIN'
  const usersQuery = useApiQuery<UsersResponse>(usersUrl, isAdmin, true)
  const users = useMemo(() => usersQuery.data?.users ?? [], [usersQuery.data])
  const stats = usersQuery.data?.stats ?? EMPTY_STATS
  const loading = status === 'loading' || (isAdmin && usersQuery.isPending)
  const fetchUsers = useRefreshApiData()
  const confirm = useConfirm()
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [addingUser, setAddingUser] = useState(false)
  const [editingUser, setEditingUser] = useState(false)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Form states
  const [newUser, setNewUser] = useState<NewUserForm>(EMPTY_NEW_USER)

  const [editUser, setEditUser] = useState<EditUserForm>(EMPTY_EDIT_USER)

  // Check authentication and permissions
  useEffect(() => {
    if (status === 'loading') return

    if (!session?.user) {
      router.push('/auth/signin')
      return
    }

    // Only ADMIN can access user management
    if (session.user.role !== 'ADMIN') {
      toast({
        title: "Akses ditolak",
        description: "Kamu nggak punya izin buat kelola pengguna",
        variant: "destructive",
      })
      router.push('/')
      return
    }
  }, [session, status, router, toast])

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, filterRole, filterStatus])

  // Handle filter changes to convert "none" to empty string
  const handleRoleChange = (value: string) => {
    setFilterRole(value === 'none' ? '' : value)
  }

  const handleStatusChange = (value: string) => {
    setFilterStatus(value === 'none' ? '' : value)
  }

  // Filter users based on search and filters
  const filteredUsers = users.filter(user => {
    const matchesSearch = !searchTerm.trim() ||
      user.name?.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.trim().toLowerCase())

    const matchesRole = !filterRole || user.role === filterRole
    const matchesStatus = !filterStatus || user.status === filterStatus

    return matchesSearch && matchesRole && matchesStatus
  })

  // Pagination
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex)

  // Handle add user
  const handleAddUser = async () => {
    try {
      setAddingUser(true)

      // Basic validation
      if (!newUser.name || !newUser.email || !newUser.password) {
        toast({
          title: "Cek lagi, ya",
          description: "Isi dulu semua kolom yang wajib",
          variant: "destructive",
        })
        return
      }

      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(newUser)
      })

      const data: UserWriteResponse = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Gagal membuat pengguna')
      }

      if (data.success) {
        toast({
          title: "Beres!",
          description: "Pengguna berhasil dibuat",
        })

        // Reset form and close modal
        setNewUser(EMPTY_NEW_USER)
        setShowAddModal(false)

        // Refresh users list
        fetchUsers()
      }
    } catch (error: unknown) {
      console.error('Error creating user:', error)
      toast({
        title: "Gagal",
        description: errorMessage(error) || "Gagal membuat pengguna",
        variant: "destructive",
      })
    } finally {
      setAddingUser(false)
    }
  }

  // Handle view user
  const handleViewUser = (user: User) => {
    setSelectedUser(user)
    setShowViewModal(true)
  }

  // Handle edit user
  const handleEditUser = (user: User) => {
    setEditUser({
      id: user.id,
      name: user.name || '',
      email: user.email,
      role: user.role,
      status: user.status,
      password: ''
    })
    setShowEditModal(true)
  }

  // Handle update user
  const handleUpdateUser = async () => {
    try {
      setEditingUser(true)

      const response = await fetch(`/api/users/${editUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          name: editUser.name,
          email: editUser.email,
          role: editUser.role,
          status: editUser.status,
          ...(editUser.password && { password: editUser.password })
        })
      })

      const data: UserWriteResponse = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Gagal memperbarui pengguna')
      }

      if (data.success) {
        toast({
          title: "Beres!",
          description: "Pengguna berhasil diperbarui",
        })

        setShowEditModal(false)
        fetchUsers()
      }
    } catch (error: unknown) {
      console.error('Error updating user:', error)
      toast({
        title: "Gagal",
        description: errorMessage(error) || "Gagal memperbarui pengguna",
        variant: "destructive",
      })
    } finally {
      setEditingUser(false)
    }
  }

  // Actions behind each row's "Manage" button; admins cannot delete themselves
  const userActions = (user: User): ManageAction[] => [
    { label: 'Lihat detail', icon: Eye, onSelect: () => handleViewUser(user) },
    { label: 'Ubah', icon: Edit, onSelect: () => handleEditUser(user) },
    ...(session?.user?.id !== user.id ? [{ label: 'Hapus', icon: Trash2, onSelect: () => handleDeleteUser(user), destructive: true }] : []),
  ]

  // Handle delete user
  const handleDeleteUser = async (user: User) => {
    const confirmed = await confirm({
      title: 'Hapus pengguna?',
      description: `"${user.name || user.email}" akan dihapus permanen dan nggak bisa masuk lagi. Tindakan ini nggak bisa dibatalkan.`,
    })
    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      const data: UserWriteResponse = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Gagal menghapus pengguna')
      }

      if (data.success) {
        toast({
          title: "Beres!",
          description: "Pengguna berhasil dihapus",
        })

        fetchUsers()
      }
    } catch (error: unknown) {
      console.error('Error deleting user:', error)
      toast({
        title: "Gagal",
        description: errorMessage(error) || "Gagal menghapus pengguna",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return <PageSkeleton />
  }

  return (
    <>
      <div className="w-full">
      {/* Header */}
      <PageHeader className="mb-8"
        title="Pengguna"
        description="Kelola pengguna dan hak aksesnya"
        actions={
          <>
            <Button variant="outline" onClick={fetchUsers} disabled={usersQuery.isFetching} aria-label="Muat ulang" className="w-12 px-0 sm:w-auto sm:px-5">
              <RefreshCw className={`w-4 h-4 sm:mr-2 ${usersQuery.isFetching ? 'animate-spin' : ''}`} />
              <span className="sr-only sm:not-sr-only">Muat ulang</span>
            </Button>
            <Button onClick={() => setShowAddModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Tambah pengguna
            </Button>
          </>
        }
      />

      <UserStatsCards stats={stats} />

      <UserFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filterRole={filterRole}
        onRoleChange={handleRoleChange}
        filterStatus={filterStatus}
        onStatusChange={handleStatusChange}
      />

      <UsersTable
        users={paginatedUsers}
        getActions={userActions}
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredUsers.length}
        pageSize={itemsPerPage}
        onPageChange={setCurrentPage}
      />

      <UsersMobileList
        users={paginatedUsers}
        totalItems={filteredUsers.length}
        getActions={userActions}
        onAdd={() => setShowAddModal(true)}
        currentPage={currentPage}
        totalPages={totalPages}
        setCurrentPage={setCurrentPage}
      />

      <AddUserDialog
        open={showAddModal}
        onOpenChange={setShowAddModal}
        value={newUser}
        onChange={setNewUser}
        onSubmit={handleAddUser}
        submitting={addingUser}
      />

      <EditUserDialog
        open={showEditModal}
        onOpenChange={setShowEditModal}
        value={editUser}
        onChange={setEditUser}
        onSubmit={handleUpdateUser}
        submitting={editingUser}
      />

      <ViewUserDialog
        open={showViewModal}
        onOpenChange={setShowViewModal}
        user={selectedUser}
      />
      </div>
    </>
  )
}
