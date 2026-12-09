'use client'

import { useState, type FormEvent } from 'react'
import { Loader2, Save, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import type { DomainListItem } from '@/components/domain-list/types'

interface EditDomainDialogProps {
  domain: DomainListItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  // Called after a successful save, to refresh the lists
  onSaved: () => void
}

export function EditDomainDialog({ domain, open, onOpenChange, onSaved }: EditDomainDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Ubah domain</DialogTitle>
          <DialogDescription>
            Perbarui info domain. Nama domain nggak bisa diubah.
          </DialogDescription>
        </DialogHeader>
        {/* The dialog content unmounts when closed, so every opening starts from the domain's saved values */}
        {domain && (
          <EditDomainForm
            key={domain.id}
            domain={domain}
            onCancel={() => onOpenChange(false)}
            onSaved={() => {
              onOpenChange(false)
              onSaved()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditDomainForm({ domain, onCancel, onSaved }: { domain: DomainListItem; onCancel: () => void; onSaved: () => void }) {
  const { toast } = useToast()
  const [editingDomain, setEditingDomain] = useState(false)
  const [editDomain, setEditDomain] = useState({
    renewalPrice: domain.renewalPrice?.toString() || '',
    notes: domain.notes || ''
  })

  const handleUpdateDomain = async (e: FormEvent) => {
    e.preventDefault()

    setEditingDomain(true)

    try {
      const response = await fetch(`/api/domains/${domain.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          renewalPrice: editDomain.renewalPrice ? parseFloat(editDomain.renewalPrice) : null,
          notes: editDomain.notes.trim() || null,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Beres!",
          description: `Domain ${domain.domain} berhasil diperbarui.`,
        })
        onSaved()
      } else {
        toast({
          title: "Gagal memperbarui domain",
          description: data.error || 'Domain gagal diperbarui. Coba lagi, ya.',
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error updating domain:', error)
      toast({
        title: "Koneksi bermasalah",
        description: 'Nggak bisa terhubung ke server. Cek koneksi kamu dulu.',
        variant: "destructive",
      })
    } finally {
      setEditingDomain(false)
    }
  }

  return (
    <form onSubmit={handleUpdateDomain} className="space-y-4 mt-4">
      <div className="space-y-2">
        <label htmlFor="editDomain" className="text-sm font-medium text-ink">
          Nama domain
        </label>
        <Input
          id="editDomain"
          value={domain.domain}
          disabled
          className="bg-cream"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="editRenewalPrice" className="text-sm font-medium text-ink">
          Harga perpanjangan (opsional)
        </label>
        <Input
          id="editRenewalPrice"
          type="number"
          step="0.01"
          placeholder="0.00"
          value={editDomain.renewalPrice}
          onChange={(e) => setEditDomain(prev => ({ ...prev, renewalPrice: e.target.value }))}
          disabled={editingDomain}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="editNotes" className="text-sm font-medium text-ink">
          Catatan (opsional)
        </label>
        <Input
          id="editNotes"
          placeholder="Info tambahan…"
          value={editDomain.notes}
          onChange={(e) => setEditDomain(prev => ({ ...prev, notes: e.target.value }))}
          disabled={editingDomain}
        />
      </div>

      <div className="flex space-x-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
          disabled={editingDomain}
        >
          <X className="w-4 h-4 mr-2" />
          Batal
        </Button>
        <Button
          type="submit"
          disabled={editingDomain}
          className="flex-1"
        >
          {editingDomain ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Menyimpan…
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Simpan perubahan
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
