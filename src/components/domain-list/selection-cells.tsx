'use client'

import { TableCell, TableHead } from '@/components/ui/table'
import { SelectCheckbox } from '@/components/domain-bulk-actions'
import type { DomainSelection } from './use-paged-domain-list'

// "Select this page" checkbox in the table header
export function SelectPageHead({ selection }: { selection: DomainSelection }) {
  return (
    <TableHead className="w-10 pr-0">
      <SelectCheckbox
        checked={selection.pageAllSelected}
        indeterminate={selection.pageSomeSelected}
        onChange={selection.togglePage}
        label="Pilih semua domain di halaman ini"
      />
    </TableHead>
  )
}

// Checkbox for one domain (table rows and mobile cards)
export function SelectDomainCheckbox({ selection, id, domain }: { selection: DomainSelection; id: string; domain: string }) {
  return (
    <SelectCheckbox
      checked={selection.isSelected(id)}
      onChange={(checked) => selection.toggle(id, checked)}
      label={`Pilih ${domain}`}
    />
  )
}

export function SelectRowCell(props: { selection: DomainSelection; id: string; domain: string }) {
  return (
    <TableCell className="w-10 pr-0">
      <SelectDomainCheckbox {...props} />
    </TableCell>
  )
}
