'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AddSingleDomainForm, EMPTY_NEW_DOMAIN, type NewDomainInput } from './add-single-domain-form'
import { AddBulkDomainsForm } from './add-bulk-domains-form'

interface AddDomainDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Called after domains were added, to refresh the lists
  onAdded: () => void
}

// "Tambah domain" dialog: one domain with price/notes, or a pasted list.
// Both forms keep what was typed while the dialog is closed or the tab switched.
export function AddDomainDialog({ open, onOpenChange, onAdded }: AddDomainDialogProps) {
  const [addMode, setAddMode] = useState<'single' | 'bulk'>('single')
  const [addingDomain, setAddingDomain] = useState(false)
  const [newDomain, setNewDomain] = useState<NewDomainInput>(EMPTY_NEW_DOMAIN)
  const [bulkDomainsText, setBulkDomainsText] = useState('')

  const close = () => onOpenChange(false)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Tambah domain baru</DialogTitle>
          <DialogDescription>
            Isi detail domain untuk mulai dipantau. Data WHOIS diambil otomatis.
          </DialogDescription>
        </DialogHeader>
        <Tabs value={addMode} onValueChange={(value) => setAddMode(value as 'single' | 'bulk')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="single" disabled={addingDomain}>Satu</TabsTrigger>
            <TabsTrigger value="bulk" disabled={addingDomain}>Banyak</TabsTrigger>
          </TabsList>
        </Tabs>
        {addMode === 'bulk' ? (
          <AddBulkDomainsForm
            text={bulkDomainsText}
            onTextChange={setBulkDomainsText}
            busy={addingDomain}
            onBusyChange={setAddingDomain}
            onCancel={close}
            onFinished={(allDone) => {
              onAdded()
              if (allDone) close()
            }}
          />
        ) : (
          <AddSingleDomainForm
            value={newDomain}
            onChange={setNewDomain}
            busy={addingDomain}
            onBusyChange={setAddingDomain}
            onCancel={close}
            onAdded={() => {
              setNewDomain(EMPTY_NEW_DOMAIN)
              close()
              onAdded()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
