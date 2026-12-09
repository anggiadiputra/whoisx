import { Loader2, Save, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { WebsiteFormFields } from './website-form-fields'
import type { Domain, EditWebsite, ServerSummary, WebsiteFieldSetter } from './types'

interface EditWebsiteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  form: EditWebsite
  onFieldChange: WebsiteFieldSetter
  domains: Domain[]
  servers: ServerSummary[]
  submitting: boolean
  onSubmit: () => void
}

export function EditWebsiteDialog({
  open,
  onOpenChange,
  form,
  onFieldChange,
  domains,
  servers,
  submitting,
  onSubmit
}: EditWebsiteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ubah website</DialogTitle>
          <DialogDescription>
            Perbarui informasi dan detail website.
          </DialogDescription>
        </DialogHeader>

        <WebsiteFormFields
          form={form}
          onFieldChange={onFieldChange}
          domains={domains}
          servers={servers}
          idPrefix="edit"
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
                Memperbarui…
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Perbarui website
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
