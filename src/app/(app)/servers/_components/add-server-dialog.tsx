'use client'

import { useState } from 'react'
import { Plus, Loader2, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  EMPTY_NEW_SERVER,
  type AvailableDomain,
  type NewServerForm,
  type ServerStatus,
  type ServerType,
} from './types'

interface AddServerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  availableDomains: AvailableDomain[]
  loadingDomains: boolean
  // Called after the server was created, to refresh the list
  onCreated: () => void
}

export function AddServerDialog({
  open,
  onOpenChange,
  availableDomains,
  loadingDomains,
  onCreated,
}: AddServerDialogProps) {
  const { toast } = useToast()
  const [addingServer, setAddingServer] = useState(false)
  const [newServer, setNewServer] = useState<NewServerForm>(EMPTY_NEW_SERVER)
  const [selectedDomainsForNew, setSelectedDomainsForNew] = useState<string[]>([])

  // Handle add server
  const handleAddServer = async () => {
    try {
      setAddingServer(true)

      // Basic validation
      if (!newServer.serverName.trim()) {
        toast({
          title: "Cek lagi, ya",
          description: "Nama server wajib diisi",
          variant: "destructive",
        })
        return
      }

      if (!newServer.provider.trim()) {
        toast({
          title: "Cek lagi, ya", 
          description: "Penyedia wajib diisi",
          variant: "destructive",
        })
        return
      }

      const response = await fetch('/api/servers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          ...newServer,
          domainIds: selectedDomainsForNew
        })
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Beres!",
          description: `Server "${newServer.serverName}" sudah ditambahkan`,
          variant: "default",
        })

        // Reset form
        setNewServer(EMPTY_NEW_SERVER)
        setSelectedDomainsForNew([])

        onOpenChange(false)
        onCreated() // Refresh data
      } else {
        toast({
          title: "Gagal",
          description: result.error || 'Server gagal ditambahkan',
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('❌ Error adding server:', error)
      toast({
        title: "Gagal",
        description: "Server gagal ditambahkan",
        variant: "destructive",
      })
    } finally {
      setAddingServer(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah server baru</DialogTitle>
          <DialogDescription>
            Tambah server hosting atau VPS baru untuk dikelola di sini.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Basic Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="serverName">Nama server *</Label>
              <Input
                id="serverName"
                placeholder="mis. Web Server 01"
                value={newServer.serverName}
                onChange={(e) => setNewServer(prev => ({ ...prev, serverName: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="provider">Penyedia *</Label>
              <Input
                id="provider"
                placeholder="mis. DigitalOcean, AWS"
                value={newServer.provider}
                onChange={(e) => setNewServer(prev => ({ ...prev, provider: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="serverType">Jenis server</Label>
              <Select value={newServer.serverType} onValueChange={(value: ServerType) => setNewServer(prev => ({ ...prev, serverType: value }))}>
                <SelectTrigger id="serverType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="HOSTING">Hosting</SelectItem>
                  <SelectItem value="VPS">VPS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={newServer.status} onValueChange={(value: ServerStatus) => setNewServer(prev => ({ ...prev, status: value }))}>
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Aktif</SelectItem>
                  <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
                  <SelectItem value="MAINTENANCE">Pemeliharaan</SelectItem>
                  <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Server Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="createdDate">Tanggal dibuat</Label>
              <Input
                id="createdDate"
                type="date"
                value={newServer.createdDate}
                onChange={(e) => setNewServer(prev => ({ ...prev, createdDate: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expiryDate">Tanggal kedaluwarsa</Label>
              <Input
                id="expiryDate"
                type="date"
                value={newServer.expiryDate}
                onChange={(e) => setNewServer(prev => ({ ...prev, expiryDate: e.target.value }))}
              />
            </div>
          </div>

          {/* Access Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                placeholder="root, admin"
                value={newServer.username}
                onChange={(e) => setNewServer(prev => ({ ...prev, username: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ipAddress">IP VPS atau Hosting</Label>
              <Input
                id="ipAddress"
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                placeholder="mis. 203.0.113.10"
                value={newServer.ipAddress}
                onChange={(e) => setNewServer(prev => ({ ...prev, ipAddress: e.target.value }))}
              />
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
            ) : availableDomains.length === 0 ? (
              <div className="text-sm text-muted py-2">
                Belum ada domain yang bisa dipasang
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-sm text-muted">
                  Pilih domain yang mau dipasang ke server ini:
                </div>
                <DomainChecklist
                  domains={availableDomains}
                  selected={selectedDomainsForNew}
                  onChange={setSelectedDomainsForNew}
                />
                {selectedDomainsForNew.length > 0 && (
                  <div className="text-sm text-on-mint">
                    {selectedDomainsForNew.length} domain dipilih
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Catatan</Label>
            <Textarea
              id="notes"
              placeholder="Catatan tambahan soal server ini…"
              value={newServer.notes}
              onChange={(e) => setNewServer(prev => ({ ...prev, notes: e.target.value }))}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="w-4 h-4 mr-2" />
            Batal
          </Button>
          <Button onClick={handleAddServer} disabled={addingServer}>
            {addingServer ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Menambahkan…
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Tambah server
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
