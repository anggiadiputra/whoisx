'use client'

import { useMemo } from 'react'
import { useApiQuery } from '@/hooks/use-api-query'
import type { BulkDomain } from '@/components/domain-bulk-actions'

export interface DomainListStats {
  total: number
  noExpiry: number
  expired: number
  expiring30: number
  expiring7: number
  expiring1: number
}

export const EMPTY_DOMAIN_STATS: DomainListStats = {
  total: 0,
  noExpiry: 0,
  expired: 0,
  expiring30: 0,
  expiring7: 0,
  expiring1: 0,
}

/** Expiry window filter: `{ within: 7 }` = expires today up to 7 days away, `{ after: 30 }` = more than 30 days away */
export type ExpiryWindow = { within: number } | { after: number } | null

interface DomainListResponse<T> {
  domains: T[]
  stats: DomainListStats
  total: number
  page: number
  pageSize: number
  matching: BulkDomain[]
}

/**
 * One page of the domain list, filtered and paginated by the API (GET /api/domains?page=…).
 * `matching` holds id/domain/server of every match, so bulk actions can still "select all".
 * The previous page stays on screen while the next one loads.
 */
export function useDomainList<T>({
  search,
  expiry,
  page,
  pageSize,
  enabled = true,
}: {
  search: string
  expiry: ExpiryWindow
  page: number
  pageSize: number
  enabled?: boolean
}) {
  const url = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
    const term = search.trim()
    if (term) params.set('search', term)
    if (expiry && 'within' in expiry) params.set('expiring', String(expiry.within))
    if (expiry && 'after' in expiry) params.set('expiringAfter', String(expiry.after))
    return `/api/domains?${params}`
  }, [search, expiry, page, pageSize])

  const query = useApiQuery<DomainListResponse<T>>(url, enabled, true)
  const data = query.data
  const total = data?.total ?? 0

  return {
    domains: data?.domains ?? [],
    matching: data?.matching ?? [],
    stats: data?.stats ?? EMPTY_DOMAIN_STATS,
    total,
    totalPages: Math.max(Math.ceil(total / pageSize), 1),
    // Index range of this page within all matches, for "showing X–Y of Z"
    startIndex: (page - 1) * pageSize,
    endIndex: Math.min(page * pageSize, total),
    loading: query.isPending && enabled,
    fetching: query.isFetching,
    error: query.error,
  }
}
