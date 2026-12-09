'use client'

import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { Loader2, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'
import { validateDomain } from './domain-form-helpers'

export interface NewDomainInput {
  domain: string
  renewalPrice: string
  notes: string
}

export const EMPTY_NEW_DOMAIN: NewDomainInput = { domain: '', renewalPrice: '', notes: '' }

interface AddSingleDomainFormProps {
  value: NewDomainInput
  onChange: Dispatch<SetStateAction<NewDomainInput>>
  busy: boolean
  onBusyChange: (busy: boolean) => void
  onCancel: () => void
  onAdded: () => void
}

export function AddSingleDomainForm({ value: newDomain, onChange: setNewDomain, busy: addingDomain, onBusyChange: setAddingDomain, onCancel, onAdded }: AddSingleDomainFormProps) {
  const { toast } = useToast()

  const handleAddDomain = async (e: FormEvent) => {
    e.preventDefault()

    // Validate domain before proceeding
    const domainError = validateDomain(newDomain.domain.trim())
    if (domainError) {
      toast({
        title: "Cek lagi, ya",
        description: domainError,
        variant: "destructive",
      })
      return
    }

    setAddingDomain(true)

    try {
      const response = await fetch('/api/domains', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          domain: newDomain.domain.trim().toLowerCase(),
          renewalPrice: newDomain.renewalPrice ? parseFloat(newDomain.renewalPrice) : null,
          notes: newDomain.notes.trim() || null,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Beres!",
          description: `Domain ${newDomain.domain} berhasil ditambahkan.`,
        })
        onAdded()
      } else {
        // Handle API errors
        toast({
          title: "Gagal menambah domain",
          description: data.error || 'Domain gagal ditambahkan. Coba lagi, ya.',
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error adding domain:', error)
      toast({
        title: "Koneksi bermasalah",
        description: 'Nggak bisa terhubung ke server. Cek koneksi kamu dulu.',
        variant: "destructive",
      })
    } finally {
      setAddingDomain(false)
    }
  }

  return (
    <form onSubmit={handleAddDomain} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="domain" className="text-sm font-medium text-ink">
          Nama domain
        </label>
        <Input
          id="domain"
          placeholder="example.com"
          value={newDomain.domain}
          onChange={(e) => setNewDomain(prev => ({ ...prev, domain: e.target.value }))}
          required
          disabled={addingDomain}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="renewalPrice" className="text-sm font-medium text-ink">
          Harga perpanjangan (opsional)
        </label>
        <Input
          id="renewalPrice"
          type="number"
          step="0.01"
          placeholder="0.00"
          value={newDomain.renewalPrice}
          onChange={(e) => setNewDomain(prev => ({ ...prev, renewalPrice: e.target.value }))}
          disabled={addingDomain}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="notes" className="text-sm font-medium text-ink">
          Catatan (opsional)
        </label>
        <Input
          id="notes"
          placeholder="Info tambahan…"
          value={newDomain.notes}
          onChange={(e) => setNewDomain(prev => ({ ...prev, notes: e.target.value }))}
          disabled={addingDomain}
        />
      </div>

      <div className="flex space-x-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
          disabled={addingDomain}
        >
          <X className="w-4 h-4 mr-2" />
          Batal
        </Button>
        <Button
          type="submit"
          disabled={addingDomain}
          className="flex-1"
        >
          {addingDomain ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Menambahkan…
            </>
          ) : (
            <>
              <Plus className="w-4 h-4 mr-2" />
              Tambah domain
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
