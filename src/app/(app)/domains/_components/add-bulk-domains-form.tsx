'use client'

import { useState, type FormEvent } from 'react'
import { Loader2, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { runBatch } from '@/lib/run-batch'
import { parseDomainList, validateDomain } from './domain-form-helpers'

interface AddBulkDomainsFormProps {
  text: string
  onTextChange: (text: string) => void
  busy: boolean
  onBusyChange: (busy: boolean) => void
  onCancel: () => void
  // `allDone` is false when some lines were left in the box to fix and retry
  onFinished: (allDone: boolean) => void
}

export function AddBulkDomainsForm({ text: bulkDomainsText, onTextChange: setBulkDomainsText, busy: addingDomain, onBusyChange: setAddingDomain, onCancel, onFinished }: AddBulkDomainsFormProps) {
  const { toast } = useToast()
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null)
  const detected = parseDomainList(bulkDomainsText).length

  const handleBulkAdd = async (e: FormEvent) => {
    e.preventDefault()

    const entries = parseDomainList(bulkDomainsText)
    const invalid = entries.filter(domain => validateDomain(domain) !== null)
    // Domains that already exist are not known here: the API answers 409 for those and they count as skipped
    const toAdd = entries.filter(domain => !invalid.includes(domain))

    if (toAdd.length === 0) {
      toast({
        title: "Nggak ada yang bisa ditambah",
        description: invalid.length
          ? `Nama domain nggak valid: ${invalid.slice(0, 5).join(', ')}`
          : 'Semua domain di daftar ini sudah ditambahkan.',
        variant: "destructive",
      })
      return
    }

    setAddingDomain(true)
    setBulkProgress({ done: 0, total: toAdd.length })
    const results = await runBatch(toAdd, async (domain) => {
      const response = await fetch('/api/domains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain }),
      })
      // 409: already added (before or in the meantime, e.g. by someone else); not a failure
      if (response.status === 409) return 'exists'
      if (!response.ok) throw new Error((await response.json().catch(() => null))?.error || 'Failed')
      return 'added'
    }, {
      onProgress: (done) => setBulkProgress({ done, total: toAdd.length }),
    })
    setBulkProgress(null)
    setAddingDomain(false)

    const added = results.filter(r => r.status === 'fulfilled' && r.value === 'added').length
    const skipped = results.filter(r => r.status === 'fulfilled' && r.value === 'exists').length
    const failed = toAdd.filter((_, i) => results[i].status === 'rejected')
    // Leave what still needs attention in the box so it can be fixed and retried
    const leftOver = [...invalid, ...failed]

    const notes = [
      skipped ? `${skipped} sudah ada` : '',
      invalid.length ? `${invalid.length} nggak valid` : '',
      failed.length ? `${failed.length} gagal` : '',
    ].filter(Boolean)
    toast({
      title: `${added} domain ditambahkan`,
      description: notes.length ? `${notes.join(', ')}.${leftOver.length ? ' Yang masih ada di daftar perlu dicek lagi.' : ''}` : undefined,
      variant: leftOver.length ? "destructive" : "default",
    })

    setBulkDomainsText(leftOver.join('\n'))
    onFinished(leftOver.length === 0)
  }

  return (
    <form onSubmit={handleBulkAdd} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="bulkDomains" className="text-sm font-medium text-ink">
          Nama domain
        </label>
        <Textarea
          id="bulkDomains"
          rows={8}
          placeholder={'example.com\nexample.org\nexample.id'}
          value={bulkDomainsText}
          onChange={(e) => setBulkDomainsText(e.target.value)}
          disabled={addingDomain}
          className="font-mono text-sm"
        />
        <p className="text-xs text-muted">
          Satu domain per baris. {detected} terdeteksi; yang sudah ada dilewati. Harga dan catatan bisa diatur nanti lewat Ubah.
        </p>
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
          disabled={addingDomain || detected === 0}
          className="flex-1"
        >
          {bulkProgress ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Menambahkan {bulkProgress.done}/{bulkProgress.total}…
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
