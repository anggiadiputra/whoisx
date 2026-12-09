'use client'

import { useCallback, useEffect, useState } from 'react'
import { useDomainList, type ExpiryWindow } from '@/hooks/use-domain-list'
import { useBulkSelection } from '@/components/domain-bulk-actions'
import type { BulkDomain } from '@/components/domain-bulk-actions'
import type { DomainListItem } from './types'

export type DomainSelection = ReturnType<typeof useBulkSelection<BulkDomain>>

/**
 * Server-paginated domain list with its page number and bulk selection.
 * `search` should already be debounced. A new search or expiry window starts again at page 1.
 */
export function usePagedDomainList({
  search,
  expiryWindow,
  enabled,
  pageSize = 10,
}: {
  search: string
  expiryWindow: ExpiryWindow
  enabled: boolean
  pageSize?: number
}) {
  // The page number belongs to one combination of filters, so changing a filter falls back to page 1
  const filterKey = JSON.stringify([search.trim(), expiryWindow])
  const [pageState, setPageState] = useState({ filterKey, page: 1 })
  const currentPage = pageState.filterKey === filterKey ? pageState.page : 1
  const setCurrentPage = useCallback((page: number) => setPageState({ filterKey, page }), [filterKey])

  const list = useDomainList<DomainListItem>({ search, expiry: expiryWindow, page: currentPage, pageSize, enabled })
  const { fetching, totalPages } = list

  // Deleting the last rows of the last page leaves us past the end: step back once fresh numbers are in
  useEffect(() => {
    if (!fetching && currentPage > totalPages) setCurrentPage(totalPages)
  }, [fetching, currentPage, totalPages, setCurrentPage])

  const selection: DomainSelection = useBulkSelection<BulkDomain>(list.matching, list.domains)

  return { ...list, currentPage, setCurrentPage, pageSize, selection }
}

export type PagedDomainList = ReturnType<typeof usePagedDomainList>
