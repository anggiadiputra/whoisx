import type { Dispatch, SetStateAction } from 'react'
import { Users, User as UserIcon, Plus, Clock, ChevronLeft, ChevronRight } from 'lucide-react'
import { ManageMenu, type ManageAction } from '@/components/manage-menu'
import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { User } from './types'
import { formatDate, getRoleBadge, getStatusBadge } from './user-helpers'

interface UsersMobileListProps {
  users: User[]
  totalItems: number
  getActions: (user: User) => ManageAction[]
  onAdd: () => void
  currentPage: number
  totalPages: number
  setCurrentPage: Dispatch<SetStateAction<number>>
}

// Mobile (below md) card list of users with its own compact pagination
export function UsersMobileList({
  users,
  totalItems,
  getActions,
  onAdd,
  currentPage,
  totalPages,
  setCurrentPage,
}: UsersMobileListProps) {
  return (
    <div className="md:hidden space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-extrabold tracking-[-0.02em]">Pengguna ({totalItems})</h3>
        <Button onClick={onAdd} size="sm">
          <Plus className="w-4 h-4 mr-2" />
          Tambah
        </Button>
      </div>

      {users.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <div className="flex flex-col items-center space-y-2">
              <Users className="w-8 h-8 text-muted" />
              <p className="text-muted">Belum ada pengguna yang cocok. Coba ubah pencarian atau filternya.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {users.map((user) => {
            const roleBadge = getRoleBadge(user.role)
            const statusBadge = getStatusBadge(user.status)

            return (
              <Card key={user.id} className="p-4">
                <div className="space-y-3">
                  {/* User Header */}
                  <div className="flex items-start gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-[14px] bg-lilac">
                        <UserIcon className="w-4 h-4 text-violet" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-[15px] font-extrabold leading-snug break-words">{user.name || 'Tanpa nama'}</h4>
                        <p className="truncate text-sm text-muted">{user.email}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <StatusPill tone={toneFromBgClass(roleBadge.color)}>{roleBadge.text}</StatusPill>
                          <StatusPill tone={toneFromBgClass(statusBadge.color)}>{statusBadge.text}</StatusPill>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* User Details */}
                  <div className="grid grid-cols-2 gap-3 text-sm [&>div]:min-w-0 [&>div]:break-words">
                    <div>
                      <span className="text-muted">Terakhir masuk:</span>
                      <div className="mt-1 flex items-center text-xs">
                        <Clock className="w-3 h-3 mr-1" />
                        {formatDate(user.lastLoginAt)}
                      </div>
                    </div>

                    <div>
                      <span className="text-muted">Dibuat:</span>
                      <div className="mt-1 font-medium text-xs">
                        {formatDate(user.createdAt)}
                      </div>
                    </div>

                    <div>
                      <span className="text-muted">Email terverifikasi:</span>
                      <div className="mt-1 font-medium text-xs">
                        {user.emailVerified ? 'Sudah' : 'Belum'}
                      </div>
                    </div>

                    <div>
                      <span className="text-muted">Sesi:</span>
                      <div className="mt-1 font-medium text-xs">
                        {user._count.sessions} aktif
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <ManageMenu actions={getActions(user)} />
                    <div className="text-xs text-muted">
                      #{user.id.slice(-8)}
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}

          {/* Mobile Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-muted">
                Halaman {currentPage} dari {totalPages}
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
