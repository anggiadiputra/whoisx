import { Eye, EyeOff, Copy } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { formatIndonesianDate } from '@/lib/utils'
import { formatDaysToExpiry, getServerStatus } from './server-utils'
import type { PasswordControls, ServerData } from './types'

interface ServerDetailDialogProps extends PasswordControls {
  open: boolean
  onOpenChange: (open: boolean) => void
  server: ServerData | null
}

export function ServerDetailDialog({
  open,
  onOpenChange,
  server: selectedServer,
  visiblePasswords,
  onTogglePassword,
  onCopyPassword,
}: ServerDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detail server</DialogTitle>
        </DialogHeader>

        {selectedServer && (
          <div className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-extrabold tracking-[-0.02em]">Informasi dasar</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted">Nama server</Label>
                  <p className="mt-1 text-sm">{selectedServer.serverName}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted">Penyedia</Label>
                  <p className="mt-1 text-sm">{selectedServer.provider}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted">Jenis</Label>
                  <p className="mt-1">
                    <Badge variant="outline">{selectedServer.serverType === 'VPS' ? 'VPS' : 'Hosting'}</Badge>
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted">Status</Label>
                  <p className="mt-1">
                    <StatusPill tone={toneFromBgClass(getServerStatus(selectedServer.status, selectedServer.daysToExpiry).color)}>{getServerStatus(selectedServer.status, selectedServer.daysToExpiry).text}</StatusPill>
                  </p>
                </div>

              </div>
            </div>

            {/* Access Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-extrabold tracking-[-0.02em]">Detail akses</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted">Username</Label>
                  <p className="mt-1 text-sm font-mono">{selectedServer.username || '–'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted">IP VPS atau Hosting</Label>
                  <p className="mt-1 text-sm font-mono">{selectedServer.ipAddress || '–'}</p>
                </div>
                {selectedServer.password && (
                  <div>
                    <Label className="text-sm font-medium text-muted">Kata sandi</Label>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className="text-sm font-mono">
                        {visiblePasswords.has(selectedServer.id) ? selectedServer.password : '••••••••'}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={() => onTogglePassword(selectedServer.id)}
                      >
                        {visiblePasswords.has(selectedServer.id) ? (
                          <EyeOff className="w-3 h-3" />
                        ) : (
                          <Eye className="w-3 h-3" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={() => onCopyPassword(selectedServer.password!, selectedServer.serverName)}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Dates */}
            <div className="space-y-4">
              <h3 className="text-lg font-extrabold tracking-[-0.02em]">Tanggal penting</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted">Tanggal dibuat</Label>
                  <p className="mt-1 text-sm">
                    {selectedServer.createdDate ? formatIndonesianDate(selectedServer.createdDate) : '–'}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted">Tanggal kedaluwarsa</Label>
                  <p className="mt-1 text-sm">
                    {selectedServer.expiryDate ? formatIndonesianDate(selectedServer.expiryDate) : '–'}
                  </p>
                </div>
                {selectedServer.daysToExpiry !== null && selectedServer.daysToExpiry !== undefined && (
                  <div>
                    <Label className="text-sm font-medium text-muted">Sisa waktu</Label>
                    <p className="mt-1 text-sm">
                      {formatDaysToExpiry(selectedServer.daysToExpiry)}
                    </p>
                  </div>
                )}
                <div>
                  <Label className="text-sm font-medium text-muted">Terakhir dicek</Label>
                  <p className="mt-1 text-sm">
                    {selectedServer.lastChecked ? formatIndonesianDate(selectedServer.lastChecked) : '–'}
                  </p>
                </div>
              </div>
            </div>

            {/* Attached domains */}
            <div className="space-y-4">
              <h3 className="text-lg font-extrabold tracking-[-0.02em]">Domain terpasang</h3>
              {selectedServer.domains?.length ? (
                <div className="flex flex-wrap gap-2">
                  {selectedServer.domains.map((domain) => (
                    <Badge key={domain.id} variant="outline" className="font-mono">{domain.domain}</Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">Belum ada domain yang dipasang</p>
              )}
            </div>

            {/* Notes */}
            {selectedServer.notes && (
              <div className="space-y-4">
                <h3 className="text-lg font-extrabold tracking-[-0.02em]">Catatan</h3>
                <p className="text-sm text-ink bg-cream p-3 rounded-2xl">
                  {selectedServer.notes}
                </p>
              </div>
            )}

            {/* Footer */}
            <div className="flex justify-end pt-4 border-t">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
