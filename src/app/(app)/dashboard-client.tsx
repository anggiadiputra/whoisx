'use client'

import { useState, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PageSkeleton } from '@/components/page-skeleton'
import { PageHeader } from '@/components/page-header'
import { WhoisDetailModal } from '@/components/whois-detail-modal'
import { RecentActivity } from '@/components/recent-activity'
import { useDebounce } from '@/hooks/use-debounce'
import { useRefreshApiData } from '@/hooks/use-api-query'
import { usePagedDomainList } from '@/components/domain-list/use-paged-domain-list'
import { useDomainEventsRefresh } from '@/components/domain-list/use-domain-events-refresh'
import type { DomainListItem } from '@/components/domain-list/types'
import NextLink from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, RefreshCw } from 'lucide-react'
import { DashboardStatsCards } from './_components/dashboard-stats-cards'
import { DomainPortfolioCard } from './_components/domain-portfolio-card'
import { RenewalPanel } from './_components/renewal-panel'
import { useUpcomingRenewalCosts } from './_components/renewal-costs'
import type { PortfolioExpiryFilter } from './_components/portfolio-filters'

export default function HomePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const fetchDomains = useRefreshApiData()
  const authenticated = status === 'authenticated'

  // Role-based permissions
  const userRole = session?.user?.role
  const canManageDomains = userRole === 'ADMIN' || userRole === 'STAFF'
  const canViewPrices = userRole === 'ADMIN' || userRole === 'FINANCE'

  const [whoisDomain, setWhoisDomain] = useState<DomainListItem | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterExpiring, setFilterExpiring] = useState<PortfolioExpiryFilter | null>(null)

  // Debounced search term for better performance
  const debouncedSearchTerm = useDebounce(searchTerm, 300)
  // Still active, expiring within N days (same window as the renewal panel)
  const expiryWindow = useMemo(() => (filterExpiring ? { within: Number(filterExpiring) } : null), [filterExpiring])

  // One page of domains, filtered and paginated by the API (cache shared with the Domains page)
  const list = usePagedDomainList({ search: debouncedSearchTerm, expiryWindow, enabled: authenticated })

  // Renewal costs for expiring domains (only loaded for roles that may see prices)
  const renewal = useUpcomingRenewalCosts(authenticated && canViewPrices)

  // Listen for domain updates and deletions from the WHOIS modal
  useDomainEventsRefresh(authenticated, fetchDomains)

  // Early returns after all hooks
  if (status === 'loading' || list.loading || renewal.loading) {
    return <PageSkeleton />
  }

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-dvh bg-cream flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Akses ditolak</CardTitle>
            <CardDescription>Masuk dulu untuk membuka beranda</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <div className="space-y-6 lg:space-y-8">
        {/* Header */}
        <PageHeader
          title="Beranda"
          description={`Selamat datang lagi, ${session?.user?.name || session?.user?.email}`}
          actions={
            <>
              <Button variant="outline" onClick={fetchDomains} disabled={list.fetching} aria-label="Muat ulang" className="w-12 px-0 sm:w-auto sm:px-5">
                <RefreshCw className={`w-4 h-4 sm:mr-2 ${list.fetching ? 'animate-spin' : ''}`} />
                <span className="sr-only sm:not-sr-only">Muat ulang</span>
              </Button>
              {canManageDomains && (
                <Button asChild>
                  <NextLink href="/domains?add=1">
                    <Plus className="w-4 h-4 mr-2" />
                    Tambah domain
                  </NextLink>
                </Button>
              )}
            </>
          }
        />

        {/* Stats Cards */}
        <DashboardStatsCards stats={list.stats} />

        {/* Main Content */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Domains Table */}
          <div className="xl:col-span-2">
            <DomainPortfolioCard
              list={list}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              filterExpiring={filterExpiring}
              onFilterChange={setFilterExpiring}
              canManageDomains={canManageDomains}
              canViewPrices={canViewPrices}
              onViewWhois={setWhoisDomain}
              onManage={() => router.push('/domains')}
              // Adding happens in the Domains page's dialog, like the header button
              onAddDomain={() => router.push('/domains?add=1')}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Jumlah Bayar */}
            {/* Hidden for roles that may not see prices; it would be an empty card */}
            {canViewPrices && <RenewalPanel costs={renewal.costs} />}

            {/* Recent Activity */}
            <RecentActivity />
          </div>
        </div>
      </div>
      {whoisDomain && (
        <WhoisDetailModal
          key={whoisDomain.id}
          domainId={whoisDomain.id}
          domainName={whoisDomain.domain}
          open
          onOpenChange={(open) => { if (!open) setWhoisDomain(null) }}
        />
      )}
    </div>
  )
}
