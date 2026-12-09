import { Server, Plus, Eye, EyeOff, Copy } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { ManageMenu, type ManageAction } from '@/components/manage-menu'
import { PaginationBar } from '@/components/pagination-bar'
import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { formatIndonesianDate } from '@/lib/utils'
import { formatDaysToExpiry, getServerStatus } from './server-utils'
import type { PasswordControls, ServerData } from './types'

interface ServerTableProps extends PasswordControls {
  // Servers on the current page
  servers: ServerData[]
  // Servers matching the filters, across all pages
  totalItems: number
  currentPage: number
  totalPages: number
  pageSize: number
  onPageChange: (page: number) => void
  canManageServers: boolean
  onAddServer: () => void
  onShowDomains: (server: ServerData) => void
  getActions: (server: ServerData) => ManageAction[]
}

// Server list for md screens and up
export function ServerTable({
  servers: paginatedServers,
  totalItems,
  currentPage,
  totalPages,
  pageSize,
  onPageChange,
  canManageServers,
  onAddServer,
  onShowDomains,
  getActions,
  visiblePasswords,
  onTogglePassword,
  onCopyPassword,
}: ServerTableProps) {
  return (
    <Card className="hidden md:block overflow-hidden">
      <CardContent className="p-0">
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Server</TableHead>
                <TableHead>Penyedia</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Kredensial</TableHead>
                <TableHead>Domain</TableHead>
                <TableHead>Kedaluwarsa</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {totalItems === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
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
                          Tambah server pertamamu
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedServers.map((server) => {
                  const serverStatus = getServerStatus(server.status, server.daysToExpiry)

                  return (
                    <TableRow key={server.id} className="hover:bg-cream">
                      <TableCell>
                        <div className="font-medium text-ink">{server.serverName}</div>
                        {server.ipAddress && (
                          <div className="text-sm text-muted">{server.ipAddress}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-ink">{server.provider}</div>
                        <div className="text-sm text-muted">{server.serverType === 'VPS' ? 'VPS' : 'Hosting'}</div>
                      </TableCell>
                      <TableCell>
                        <StatusPill tone={toneFromBgClass(serverStatus.color)}>{serverStatus.text}</StatusPill>
                      </TableCell>
                      <TableCell>
                        {server.username ? (
                          <div className="font-mono text-sm text-ink">{server.username}</div>
                        ) : (
                          <div className="text-sm text-muted">Belum ada username</div>
                        )}
                        {server.password && (
                          <div className="flex items-center space-x-2">
                            <div className="flex items-center space-x-1">
                              <span className="font-mono text-sm">
                                {visiblePasswords.has(server.id) 
                                  ? server.password 
                                  : '••••••••'
                                }
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => onTogglePassword(server.id)}
                                title={visiblePasswords.has(server.id) ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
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
                                title="Salin kata sandi"
                              >
                                <Copy className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          className="text-sm text-violet hover:underline"
                          onClick={() => onShowDomains(server)}
                          title="Lihat domain yang terpasang"
                        >
                          {server.domainCount || 0} domain
                        </button>
                      </TableCell>
                      <TableCell>
                        {server.expiryDate ? (
                          <div className="text-sm">
                            <div>{formatIndonesianDate(server.expiryDate)}</div>
                            {server.daysToExpiry !== null && server.daysToExpiry !== undefined && (
                              <div className="text-muted">
                                {formatDaysToExpiry(server.daysToExpiry)}
                              </div>
                            )}
                          </div>
                        ) : (
                          '–'
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <ManageMenu actions={getActions(server)} />
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={onPageChange}
          itemLabel="server"
          className="px-6 py-4 border-t"
        />
      </CardContent>
    </Card>
  )
}
