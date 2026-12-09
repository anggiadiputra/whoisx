import type { ComponentProps } from 'react'
import type { ManageAction } from '@/components/manage-menu'
import type { PaginationBar } from '@/components/pagination-bar'
import type { DomainListItem } from '@/components/domain-list/types'
import type { DomainSelection } from '@/components/domain-list/use-paged-domain-list'

export type DomainPagination = Omit<ComponentProps<typeof PaginationBar>, 'itemLabel' | 'className'>

// Props shared by the desktop table and the mobile card list
export interface DomainListViewProps {
  // This page of matches; `pagination.totalItems` counts them across every page (0 shows the empty state)
  domains: DomainListItem[]
  canManageDomains: boolean
  selection: DomainSelection
  actionsFor: (domain: DomainListItem) => ManageAction[]
  onAddFirst: () => void
  pagination: DomainPagination
}
