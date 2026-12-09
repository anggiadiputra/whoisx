'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PaginationBar } from '@/components/pagination-bar'
import { DomainBulkActions } from '@/components/domain-bulk-actions'
import type { DomainListItem } from '@/components/domain-list/types'
import type { PagedDomainList } from '@/components/domain-list/use-paged-domain-list'
import { PortfolioFilters, type PortfolioExpiryFilter } from './portfolio-filters'
import { PortfolioEmptyState } from './portfolio-empty-state'
import { PortfolioTable } from './portfolio-table'
import { PortfolioMobileList } from './portfolio-mobile-list'

interface DomainPortfolioCardProps {
  list: PagedDomainList
  searchTerm: string
  onSearchChange: (value: string) => void
  filterExpiring: PortfolioExpiryFilter | null
  onFilterChange: (value: PortfolioExpiryFilter | null) => void
  canManageDomains: boolean
  canViewPrices: boolean
  onViewWhois: (domain: DomainListItem) => void
  // "Kelola di Domain": open the Domains page
  onManage: () => void
  onAddDomain: () => void
}

// "Portofolio domain": one page of domains with search, expiry tabs and bulk actions
export function DomainPortfolioCard({
  list,
  searchTerm,
  onSearchChange,
  filterExpiring,
  onFilterChange,
  canManageDomains,
  canViewPrices,
  onViewWhois,
  onManage,
  onAddDomain,
}: DomainPortfolioCardProps) {
  const { selection } = list
  const viewProps = { domains: list.domains, canManageDomains, canViewPrices, selection }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Portofolio domain</CardTitle>
          <CardDescription>Kelola dan pantau semua domain kamu</CardDescription>
        </div>

        <PortfolioFilters
          searchTerm={searchTerm}
          onSearchChange={onSearchChange}
          filterExpiring={filterExpiring}
          onFilterChange={onFilterChange}
        />
      </CardHeader>

      <CardContent>
        {list.total === 0 ? (
          <PortfolioEmptyState
            filtered={Boolean(searchTerm || filterExpiring)}
            onAdd={canManageDomains ? onAddDomain : undefined}
          />
        ) : (
          <>
            {canManageDomains && selection.selected.length > 0 && (
              <div className="mb-4">
                <DomainBulkActions
                  selected={selection.selected}
                  onClear={selection.clear}
                  totalMatching={list.total}
                  onSelectAllMatching={selection.selectAllMatching}
                />
              </div>
            )}

            <PortfolioTable {...viewProps} />
            <PortfolioMobileList {...viewProps} onViewWhois={onViewWhois} onManage={onManage} />
          </>
        )}

        <PaginationBar
          currentPage={list.currentPage}
          totalPages={list.totalPages}
          totalItems={list.total}
          pageSize={list.pageSize}
          onPageChange={list.setCurrentPage}
          itemLabel="domain"
          className="mt-4 pt-4 border-t"
        />
      </CardContent>
    </Card>
  )
}
