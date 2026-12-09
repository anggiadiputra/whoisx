'use client'

import { useState } from 'react'
import { Copy, Eye, EyeOff, Globe, Monitor, MonitorOff } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { useToast } from '@/hooks/use-toast'
import { websiteAddress } from '@/lib/subdomain'
import { getStatusBadge } from './helpers'
import { ServerLine } from './server-line'
import type { Website } from './types'

interface WebsiteDetailDialogProps {
  website: Website | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function WebsiteDetailDialog({ website: selectedWebsite, open, onOpenChange }: WebsiteDetailDialogProps) {
  const { toast } = useToast()
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set())

  // Toggle password visibility
  const togglePasswordVisibility = (websiteId: string) => {
    setVisiblePasswords(prev => {
      const newSet = new Set(prev)
      if (newSet.has(websiteId)) {
        newSet.delete(websiteId)
      } else {
        newSet.add(websiteId)
      }
      return newSet
    })
  }

  // Copy password to clipboard
  const copyPassword = async (password: string) => {
    try {
      await navigator.clipboard.writeText(password)
      toast({
        title: "Beres!",
        description: "Kata sandi sudah disalin",
      })
    } catch {
      toast({
        title: "Gagal",
        description: "Kata sandi nggak bisa disalin. Coba lagi, ya.",
        variant: "destructive",
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detail website</DialogTitle>
          <DialogDescription>
            Informasi lengkap {selectedWebsite?.siteName}
          </DialogDescription>
        </DialogHeader>

        {selectedWebsite && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-muted">Nama situs</Label>
                <p className="text-sm font-medium">{selectedWebsite.siteName}</p>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted">Domain</Label>
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-violet" />
                  <p className="text-sm font-mono">{websiteAddress(selectedWebsite.subdomain, selectedWebsite.domain.domain)}</p>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted">Server</Label>
                <div className="mt-1">
                  <ServerLine website={selectedWebsite} />
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted">Status</Label>
                <div className="flex items-center gap-2">
                  {(() => {
                    const statusBadge = getStatusBadge(selectedWebsite.status)
                    return (
                      <StatusPill tone={toneFromBgClass(statusBadge.color)}>{statusBadge.text}</StatusPill>
                    )
                  })()}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted">Status online</Label>
                <div className="flex items-center gap-2">
                  {selectedWebsite.isLive ? (
                    <>
                      <Monitor className="w-4 h-4 text-on-mint" />
                      <span className="text-on-mint text-sm font-medium">Online</span>
                    </>
                  ) : (
                    <>
                      <MonitorOff className="w-4 h-4 text-st-no" />
                      <span className="text-st-no text-sm font-medium">Offline</span>
                    </>
                  )}
                </div>
              </div>

              {selectedWebsite.username && (
                <div>
                  <Label className="text-sm font-medium text-muted">Username</Label>
                  <p className="text-sm font-mono">{selectedWebsite.username}</p>
                </div>
              )}

              {selectedWebsite.password && (
                <div>
                  <Label className="text-sm font-medium text-muted">Kata sandi</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono">
                      {visiblePasswords.has(selectedWebsite.id)
                        ? selectedWebsite.password
                        : '••••••••'
                      }
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => togglePasswordVisibility(selectedWebsite.id)}
                    >
                      {visiblePasswords.has(selectedWebsite.id) ? (
                        <EyeOff className="w-3 h-3" />
                      ) : (
                        <Eye className="w-3 h-3" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => copyPassword(selectedWebsite.password!)}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              )}

              {selectedWebsite.cms && (
                <div>
                  <Label className="text-sm font-medium text-muted">CMS</Label>
                  <Badge variant="outline" className="text-xs">
                    {selectedWebsite.cms}
                  </Badge>
                </div>
              )}

              <div>
                <Label className="text-sm font-medium text-muted">Dibuat</Label>
                <p className="text-sm">{new Date(selectedWebsite.createdAt).toLocaleDateString('id-ID')}</p>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted">Terakhir diperbarui</Label>
                <p className="text-sm">{new Date(selectedWebsite.updatedAt).toLocaleDateString('id-ID')}</p>
              </div>
            </div>

            {selectedWebsite.description && (
              <div>
                <Label className="text-sm font-medium text-muted">Deskripsi</Label>
                <p className="text-sm">{selectedWebsite.description}</p>
              </div>
            )}

            {selectedWebsite.notes && (
              <div>
                <Label className="text-sm font-medium text-muted">Catatan</Label>
                <p className="text-sm whitespace-pre-wrap">{selectedWebsite.notes}</p>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
