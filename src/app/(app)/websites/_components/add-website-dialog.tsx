import { Loader2, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { WebsiteFormFields } from './website-form-fields'
import type { Domain, NewWebsite, ServerSummary, WebsiteFieldSetter } from './types'

interface AddWebsiteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  form: NewWebsite
  onFieldChange: WebsiteFieldSetter
  domains: Domain[]
  servers: ServerSummary[]
  loadingDomains: boolean
  submitting: boolean
  onSubmit: () => void
}

export function AddWebsiteDialog({
  open,
  onOpenChange,
  form,
  onFieldChange,
  domains,
  servers,
  loadingDomains,
  submitting,
  onSubmit
}: AddWebsiteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Tambah website baru</DialogTitle>
          <DialogDescription>
            Tambah website baru lengkap dengan domain dan detailnya.
          </DialogDescription>
        </DialogHeader>

        <WebsiteFormFields
          form={form}
          onFieldChange={onFieldChange}
          domains={domains}
          servers={servers}
          loadingDomains={loadingDomains}
        />

        <div className="flex justify-end gap-4 mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="w-4 h-4 mr-2" />
            Batal
          </Button>
          <Button onClick={onSubmit} disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Menambahkan…
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Tambah website
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
