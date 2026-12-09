import { Search, Filter } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface ServerFiltersProps {
  searchTerm: string
  onSearchTermChange: (value: string) => void
  filterType: string
  onFilterTypeChange: (value: string) => void
  filterStatus: string
  onFilterStatusChange: (value: string) => void
}

export function ServerFilters({
  searchTerm,
  onSearchTermChange,
  filterType,
  onFilterTypeChange,
  filterStatus,
  onFilterStatusChange,
}: ServerFiltersProps) {
  return (
    <Card>
      <CardContent className="p-5 md:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input
                placeholder="Cari server…"
                value={searchTerm}
                onChange={(e) => onSearchTermChange(e.target.value)}
                className="pl-11"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Select value={filterType} onValueChange={onFilterTypeChange}>
              <SelectTrigger className="w-full whitespace-nowrap sm:flex-1 lg:w-auto lg:min-w-[190px] lg:flex-none">
                <Filter className="w-4 h-4 shrink-0 text-muted" />
                <SelectValue placeholder="Jenis" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua jenis</SelectItem>
                <SelectItem value="hosting">Hosting</SelectItem>
                <SelectItem value="vps">VPS</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={onFilterStatusChange}>
              <SelectTrigger className="w-full whitespace-nowrap sm:flex-1 lg:w-auto lg:min-w-[190px] lg:flex-none">
                <Filter className="w-4 h-4 shrink-0 text-muted" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua status</SelectItem>
                <SelectItem value="active">Aktif</SelectItem>
                <SelectItem value="suspended">Ditangguhkan</SelectItem>
                <SelectItem value="expired">Kedaluwarsa</SelectItem>
                <SelectItem value="maintenance">Pemeliharaan</SelectItem>
                <SelectItem value="cancelled">Dibatalkan</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
