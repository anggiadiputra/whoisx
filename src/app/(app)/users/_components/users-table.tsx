import { ManageMenu, type ManageAction } from '@/components/manage-menu'
import { PaginationBar } from '@/components/pagination-bar'
import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { User } from './types'
import { formatDate, getRoleBadge, getStatusBadge } from './user-helpers'

interface UsersTableProps {
  users: User[]
  getActions: (user: User) => ManageAction[]
  currentPage: number
  totalPages: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
}

// Desktop (md and up) list of users with pagination
export function UsersTable({
  users,
  getActions,
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: UsersTableProps) {
  return (
    <Card className="hidden md:block overflow-hidden">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pengguna</TableHead>
                <TableHead>Peran</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Aktivitas</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => {
                const roleBadge = getRoleBadge(user.role)
                const statusBadge = getStatusBadge(user.status)

                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{user.name || 'Tanpa nama'}</div>
                        <div className="text-sm text-muted">{user.email}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusPill tone={toneFromBgClass(roleBadge.color)}>{roleBadge.text}</StatusPill>
                    </TableCell>
                    <TableCell>
                      <StatusPill tone={toneFromBgClass(statusBadge.color)}>{statusBadge.text}</StatusPill>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-ink">Terakhir masuk: {formatDate(user.lastLoginAt)}</div>
                      <div className="text-sm text-muted">Bergabung {formatDate(user.createdAt)}</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <ManageMenu actions={getActions(user)} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={onPageChange}
          itemLabel="pengguna"
          className="mt-6"
        />
      </CardContent>
    </Card>
  )
}
