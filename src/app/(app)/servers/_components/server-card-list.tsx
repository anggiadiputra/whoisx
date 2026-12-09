import type { Dispatch, SetStateAction } from 'react'
import { Server, Plus, Eye, EyeOff, Copy, ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ManageMenu, type ManageAction } from '@/components/manage-menu'
import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { formatIndonesianDate } from '@/lib/utils'
import { getServerStatus, getServerTypeIcon } from './server-utils'
import type { PasswordControls, ServerData } from './types'

interface ServerCardListProps extends PasswordControls {
  // Servers on the current page
  servers: ServerData[]
  // Servers matching the filters, across all pages
  totalItems: number
  currentPage: number
  totalPages: number
  setCurrentPage: Dispatch<SetStateAction<number>>
  canManageServers: boolean
  onAddServer: () => void
  onShowDomains: (server: ServerData) => void
  getActions: (server: ServerData) => ManageAction[]
}

// Server list for screens below md
export function ServerCardList({
  servers: paginatedServers,
  totalItems,
  currentPage,
  totalPages,
  setCurrentPage,
  canManageServers,
  onAddServer,
  onShowDomains,
  getActions,
  visiblePasswords,
  onTogglePassword,
  onCopyPassword,
}: ServerCardListProps) {
  return (
    <div className="md:hidden space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-extrabold tracking-[-0.02em]">Server ({totalItems})</h3>
        {canManageServers && (
          <Button onClick={onAddServer} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Tambah
          </Button>
        )}
      </div>

      {totalItems === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <div className="flex flex-col items-center gap-2">
              <Server className="w-12 h-12 text-muted" />
              <p className="text-muted">Nggak ada server yang ditemukan</p>
              {canManageServers && (
                <Button 
                  variant="outline" 
                  onClick={onAddServer}
                  className="mt-2"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Tambah server
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {paginatedServers.map((server) => {
            const serverStatus = getServerStatus(server.status, server.daysToExpiry)
            const ServerIcon = getServerTypeIcon(server.serverType)

            return (
              <Card key={server.id} className="p-4">
                <div className="space-y-3">
                  {/* Server Header */}
                  <div className="flex items-start gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-[14px] bg-lilac">
                        <ServerIcon className="w-4 h-4 text-violet" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-[15px] font-extrabold leading-snug break-words">{server.serverName}</h4>
                        <p className="truncate text-sm text-muted">{server.provider}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline" className="text-xs">
                            {server.serverType === 'VPS' ? 'VPS' : 'Hosting'}
                          </Badge>
                          <StatusPill tone={toneFromBgClass(serverStatus.color)}>{serverStatus.text}</StatusPill>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Server Details */}
                  <div className="grid grid-cols-2 gap-3 text-sm [&>div]:min-w-0 [&>div]:break-words">
                    <div>
                      <span className="text-muted">Username:</span>
                      <div className="mt-1 font-medium">
                        {server.username || '–'}
                      </div>
                    </div>

                    <div>
                      <span className="text-muted">IP:</span>
                      <div className="mt-1 font-mono text-xs font-medium">
                        {server.ipAddress || '–'}
                      </div>
                    </div>

                    {server.password && (
                      <div>
                        <span className="text-muted">Kata sandi:</span>
                        <div className="mt-1 flex items-center space-x-2">
                          <span className="font-mono text-xs">
                            {visiblePasswords.has(server.id) ? server.password : '••••••••'}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => onTogglePassword(server.id)}
                          >
                            {visiblePasswords.has(server.id) ? (
                              <EyeOff className="w-3 h-3" />
                            ) : (
                              <Eye className="w-3 h-3" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => onCopyPassword(server.password!, server.serverName)}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    )}

                    <div>
                      <span className="text-muted">Domain:</span>
                      <div className="mt-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-violet hover:text-violet-dark"
                          onClick={() => onShowDomains(server)}
                        >
                          {server.domainCount} domain
                        </Button>
                      </div>
                    </div>

                    <div>
                      <span className="text-muted">Kedaluwarsa:</span>
                      <div className="mt-1 font-medium">
                        {server.expiryDate ? formatIndonesianDate(server.expiryDate) : '–'}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <ManageMenu actions={getActions(server)} />
                    <div className="text-xs text-muted">
                      #{server.id.slice(-8)}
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
