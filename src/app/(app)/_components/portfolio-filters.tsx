'use client'

import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Expiry tabs on the dashboard: expiring within this many days
export type PortfolioExpiryFilter = '30' | '7' | '1'

interface PortfolioFiltersProps {
  searchTerm: string
  onSearchChange: (value: string) => void
  filterExpiring: PortfolioExpiryFilter | null
  onFilterChange: (value: PortfolioExpiryFilter | null) => void
}

// Toolbar: search + filter share one row and one height (52px)
export function PortfolioFilters({ searchTerm, onSearchChange, filterExpiring, onFilterChange }: PortfolioFiltersProps) {
  return (
    <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full lg:order-last lg:w-72">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input
          type="search"
          aria-label="Cari domain"
          placeholder="Cari domain…"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-[52px] pl-11"
        />
      </div>

      <Tabs value={filterExpiring || 'all'} onValueChange={(value) => onFilterChange(value === 'all' ? null : value as PortfolioExpiryFilter)}>
        <TabsList className="grid w-full grid-cols-4 lg:flex lg:w-fit">
          <TabsTrigger value="all" className="lg:flex-none lg:px-4">
            Semua<span className="hidden sm:inline">&nbsp;domain</span>
          </TabsTrigger>
          <TabsTrigger value="30" className="lg:flex-none lg:px-4">30 hari</TabsTrigger>
          <TabsTrigger value="7" className="lg:flex-none lg:px-4">7 hari</TabsTrigger>
          <TabsTrigger value="1" className="lg:flex-none lg:px-4">1 hari</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  )
}
