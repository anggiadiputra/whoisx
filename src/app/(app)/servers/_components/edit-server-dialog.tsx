'use client'

import { useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { Loader2, X, Save } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { DomainChecklist } from '@/components/domain-checklist'
import {
  EMPTY_EDIT_SERVER,
  type AvailableDomain,
  type EditServerForm,
  type ServerData,
  type ServerStatus,
  type ServerType,
} from './types'

interface EditServerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  // The form is filled by the page when a row's "Ubah" action is picked
  editServer: EditServerForm
  setEditServer: Dispatch<SetStateAction<EditServerForm>>
  selectedDomains: string[]
  setSelectedDomains: Dispatch<SetStateAction<string[]>>
  servers: ServerData[]
  availableDomains: AvailableDomain[]
  loadingDomains: boolean
  // Called after the server was saved, to refresh the list
  onUpdated: () => void
}

export function EditServerDialog({
  open,
  onOpenChange,
  editServer,
  setEditServer,
  selectedDomains,
  setSelectedDomains,
  servers,
  availableDomains,
  loadingDomains,
  onUpdated,
}: EditServerDialogProps) {
  const { toast } = useToast()
  const [editingServer, setEditingServer] = useState(false)

  // Domains already on this server first, then the unassigned ones
  const editDomainOptions = useMemo(() => {
    const assigned = servers.find(s => s.id === editServer.id)?.domains ?? []
    const assignedIds = new Set(assigned.map(d => d.id))
    return [
      ...assigned.map(d => ({ id: d.id, domain: d.domain, badge: 'Sudah terpasang' })),
      ...availableDomains.filter(d => !assignedIds.has(d.id)),
    ]
  }, [servers, editServer.id, availableDomains])

  // Update server
  const handleUpdateServer = async () => {
    if (!editServer.serverName.trim() || !editServer.provider.trim()) {
      toast({
        title: "Cek lagi, ya",
        description: "Nama server dan penyedia wajib diisi",
        variant: "destructive",
      })
      return
    }

    setEditingServer(true)

    try {
      const response = await fetch(`/api/servers/${editServer.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          serverName: editServer.serverName.trim(),
          provider: editServer.provider.trim(),
          serverType: editServer.serverType,
          status: editServer.status,
          createdDate: editServer.createdDate || null,
          expiryDate: editServer.expiryDate || null,
          ipAddress: editServer.ipAddress.trim() || null,
          username: editServer.username.trim() || null,
          password: editServer.password.trim() || null,
          notes: editServer.notes.trim() || null,
          domainIds: selectedDomains
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Server gagal diperbarui')
      }

      // The body is not used, but reading it keeps a malformed response on the error path
      await response.json()

      toast({
        title: "Beres!",
        description: `${editServer.serverName} sudah diperbarui`,
        variant: "default",
      })

      // Reset form and close modal
      setEditServer(EMPTY_EDIT_SERVER)
      setSelectedDomains([])
      onOpenChange(false)

      // Refresh servers list
      onUpdated()

    } catch (error) {
      console.error('Error updating server:', error)
      toast({
        title: "Gagal memperbarui",
        description: error instanceof Error ? error.message : "Server gagal diperbarui",
        variant: "destructive",
      })
    } finally {
      setEditingServer(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ubah server</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-extrabold tracking-[-0.02em]">Informasi dasar</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-serverName">Nama server *</Label>
                <Input
                  id="edit-serverName"
                  placeholder="Web Server 01"
                  value={editServer.serverName}
                  onChange={(e) => setEditServer(prev => ({ ...prev, serverName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-provider">Penyedia *</Label>
                <Input
                  id="edit-provider"
                  placeholder="DigitalOcean, AWS, dll."
                  value={editServer.provider}
                  onChange={(e) => setEditServer(prev => ({ ...prev, provider: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-serverType">Jenis server</Label>
                <Select value={editServer.serverType} onValueChange={(value: ServerType) => setEditServer(prev => ({ ...prev, serverType: value }))}>
                  <SelectTrigger id="edit-serverType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HOSTING">Hosting</SelectItem>
                    <SelectItem value="VPS">VPS</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select value={editServer.status} onValueChange={(value: ServerStatus) => setEditServer(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger id="edit-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Aktif</SelectItem>
                    <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
                    <SelectItem value="EXPIRED">Kedaluwarsa</SelectItem>
                    <SelectItem value="MAINTENANCE">Pemeliharaan</SelectItem>
                    <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
                  </SelectContent>
                </Select>
              </div>

            </div>
          </div>

          {/* Dates */}
          <div className="space-y-4">
            <h3 className="text-lg font-extrabold tracking-[-0.02em]">Tanggal penting</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-createdDate">Tanggal dibuat</Label>
                <Input
                  id="edit-createdDate"
                  type="date"
                  value={editServer.createdDate}
                  onChange={(e) => setEditServer(prev => ({ ...prev, createdDate: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-expiryDate">Tanggal kedaluwarsa</Label>
                <Input
                  id="edit-expiryDate"
                  type="date"
                  value={editServer.expiryDate}
                  onChange={(e) => setEditServer(prev => ({ ...prev, expiryDate: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Access Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-extrabold tracking-[-0.02em]">Detail akses</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="edit-ipAddress">IP VPS atau Hosting</Label>
                <Input
                  id="edit-ipAddress"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="mis. 203.0.113.10"
                  value={editServer.ipAddress}
                  onChange={(e) => setEditServer(prev => ({ ...prev, ipAddress: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-username">Username</Label>
                <Input
                  id="edit-username"
                  placeholder="root, admin"
                  value={editServer.username}
                  onChange={(e) => setEditServer(prev => ({ ...prev, username: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-password">Kata sandi</Label>
                <Input
                  id="edit-password"
                  type="password"
                  placeholder="Masukkan kata sandi server"
                  value={editServer.password}
                  onChange={(e) => setEditServer(prev => ({ ...prev, password: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Domain Selection */}
          <div className="space-y-2">
            <Label>Pasang domain (opsional)</Label>
            {loadingDomains ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                <span className="text-sm text-muted">Memuat domain…</span>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-sm text-muted">
                  Pilih domain yang mau dipasang ke server ini:
                </div>
                <DomainChecklist
                  domains={editDomainOptions}
                  selected={selectedDomains}
                  onChange={setSelectedDomains}
                />
                {selectedDomains.length > 0 && (
                  <div className="text-sm text-on-mint">
                    {selectedDomains.length} domain dipilih
                  </div>
                )}
                {availableDomains.length === 0 && (!editServer.id || !servers.find(s => s.id === editServer.id)?.domains?.length) && (
                  <div className="text-sm text-muted py-2">
                    Belum ada domain yang bisa dipasang
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="edit-notes">Catatan</Label>
            <Textarea
              id="edit-notes"
              placeholder="Catatan tambahan soal server ini…"
              value={editServer.notes}
              onChange={(e) => setEditServer(prev => ({ ...prev, notes: e.target.value }))}
              rows={3}
            />
          </div>

          {/* Footer */}
          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={editingServer}
            >
              <X className="w-4 h-4 mr-2" />
              Batal
            </Button>
            <Button 
              onClick={handleUpdateServer}
              disabled={editingServer}
            >
              {editingServer ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Memperbarui…
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Perbarui server
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
