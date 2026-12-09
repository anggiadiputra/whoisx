import { Globe } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatIndonesianDate } from '@/lib/utils'
import { getDomainStatusClass } from './server-utils'
import type { ServerData } from './types'

interface ServerDomainsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  server: ServerData | null
}

export function ServerDomainsDialog({ open, onOpenChange, server: selectedServerForDomains }: ServerDomainsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Domain terpasang</DialogTitle>
          <DialogDescription>
            Domain yang dipasang ke {selectedServerForDomains?.serverName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {selectedServerForDomains?.domains && selectedServerForDomains.domains.length > 0 ? (
            <div className="space-y-3">
              <div className="text-sm text-muted">
                Total: {selectedServerForDomains.domains.length} domain
              </div>

              <div className="max-h-96 overflow-y-auto space-y-2">
                {selectedServerForDomains.domains.map((domain) => (
                  <div 
                    key={domain.id} 
                    className="flex items-center justify-between p-3 border rounded-2xl hover:bg-cream"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-sm">{domain.domain}</div>
                      <div className="text-xs text-muted mt-1">
                        Status: <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getDomainStatusClass(domain.status)}`}>
                          {domain.status}
                        </span>
                      </div>
                    </div>

                    {domain.expiryDate && (
                      <div className="text-right text-xs text-muted">
                        <div>Kedaluwarsa:</div>
                        <div className="font-medium">
                          {formatIndonesianDate(domain.expiryDate)}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Globe className="w-12 h-12 text-muted mx-auto mb-3" />
              <p className="text-muted">Belum ada domain yang dipasang ke server ini</p>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
