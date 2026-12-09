'use client'

import { useApiQuery } from '@/hooks/use-api-query'
import type { DomainListItem } from '@/components/domain-list/types'

export interface RenewalCosts {
  expiring30: number
  expiring7: number
  expiring1: number
  total: number
}

type PricedDomain = Pick<DomainListItem, 'renewalPrice' | 'daysToExpiry'>

// Renewal prices of still-active domains, summed per expiry window; `total` covers every domain given
export function sumRenewalCosts(domains: PricedDomain[]): RenewalCosts {
  const costs: RenewalCosts = {
    expiring30: 0,
    expiring7: 0,
    expiring1: 0,
    total: 0
  }

  domains.forEach(domain => {
    const price = domain.renewalPrice ? parseFloat(domain.renewalPrice.toString()) : 0
    const days = domain.daysToExpiry

    if (days !== null && days >= 0 && price > 0) {
      if (days <= 1) {
        costs.expiring1 += price
      }
      if (days <= 7) {
        costs.expiring7 += price
      }
      if (days <= 30) {
        costs.expiring30 += price
      }
      costs.total += price
    }
  })

  return costs
}

// Unpaginated GET /api/domains: every match comes back
const EXPIRING_30_URL = '/api/domains?expiring=30'
// expiringAfter=-1: expires today or later, i.e. every domain that is still active
const ACTIVE_URL = '/api/domains?expiringAfter=-1'

function usePricedDomains(url: string, enabled: boolean) {
  const query = useApiQuery<{ domains: PricedDomain[] }>(url, enabled)
  return { costs: sumRenewalCosts(query.data?.domains ?? []), loading: query.isPending && enabled }
}

// Costs of the domains expiring within 30 days (the 30/7/1-day figures); only these few are loaded
export function useUpcomingRenewalCosts(enabled: boolean) {
  return usePricedDomains(EXPIRING_30_URL, enabled)
}

// Every active domain, for the "Total portofolio" figure; load it only when it is shown
export function usePortfolioRenewalTotal(enabled: boolean) {
  const { costs, loading } = usePricedDomains(ACTIVE_URL, enabled)
  return { total: costs.total, loading }
}
