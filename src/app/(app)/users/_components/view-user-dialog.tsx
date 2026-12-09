import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { User } from './types'
import { formatDate, getRoleBadge, getStatusBadge } from './user-helpers'

interface ViewUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User | null
}

// Read-only details of one user
export function ViewUserDialog({ open, onOpenChange, user }: ViewUserDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Detail pengguna</DialogTitle>
          <DialogDescription>
            Lihat data pengguna dan detail akunnya.
          </DialogDescription>
        </DialogHeader>

        {user && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-muted">Nama</Label>
                <p className="text-sm">{user.name || 'Tanpa nama'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted">Email</Label>
                <p className="text-sm">{user.email}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted">Peran</Label>
                <StatusPill tone={toneFromBgClass(getRoleBadge(user.role).color)}>{getRoleBadge(user.role).text}</StatusPill>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted">Status</Label>
                <StatusPill tone={toneFromBgClass(getStatusBadge(user.status).color)}>{getStatusBadge(user.status).text}</StatusPill>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted">Email terverifikasi</Label>
                <p className="text-sm">{user.emailVerified ? 'Sudah' : 'Belum'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted">Sesi aktif</Label>
                <p className="text-sm">{user._count.sessions}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted">Terakhir masuk</Label>
                <p className="text-sm">{formatDate(user.lastLoginAt)}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted">Dibuat</Label>
                <p className="text-sm">{formatDate(user.createdAt)}</p>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
