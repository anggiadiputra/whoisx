'use client'

import { Search } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ExpiryFilter } from './expiry-filter'

interface DomainFiltersProps {
  searchTerm: string
  onSearchChange: (value: string) => void
  filterExpiring: ExpiryFilter | null
  onFilterChange: (value: ExpiryFilter | null) => void
}

export function DomainFilters({ searchTerm, onSearchChange, filterExpiring, onFilterChange }: DomainFiltersProps) {
  return (
    <Card className="mb-6">
      <CardContent className="p-5 md:p-6">
        {/* Search + filter share one row and one height (52px), like the dashboard */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              type="search"
              aria-label="Cari domain"
              placeholder="Cari domain, registrar, atau catatan…"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-[52px] pl-11"
            />
          </div>

          <Tabs value={filterExpiring || 'all'} onValueChange={(value) => onFilterChange(value === 'all' ? null : value as ExpiryFilter)}>
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 lg:flex lg:w-fit">
              <TabsTrigger value="all" className="lg:flex-none lg:px-4">Semua</TabsTrigger>
              <TabsTrigger value="critical" className="lg:flex-none lg:px-4">Kritis</TabsTrigger>
              <TabsTrigger value="warning" className="lg:flex-none lg:px-4">Peringatan</TabsTrigger>
              <TabsTrigger value="attention" className="lg:flex-none lg:px-4">Perhatian</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardContent>
    </Card>
  )
}
