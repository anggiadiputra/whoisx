import { Search, Filter } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface WebsiteFiltersProps {
  searchTerm: string
  onSearchChange: (value: string) => void
  filterStatus: string
  onFilterStatusChange: (value: string) => void
}

export function WebsiteFilters({ searchTerm, onSearchChange, filterStatus, onFilterStatusChange }: WebsiteFiltersProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-4 mb-6">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input
          placeholder="Cari website, domain, atau CMS…"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="bg-white pl-11 shadow-card"
        />
      </div>

      <Select value={filterStatus} onValueChange={onFilterStatusChange}>
        <SelectTrigger className="w-full whitespace-nowrap bg-white shadow-card sm:w-auto sm:min-w-52">
          <Filter className="w-4 h-4 shrink-0 text-muted" />
          <SelectValue placeholder="Filter status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Semua status</SelectItem>
          <SelectItem value="ACTIVE">Aktif</SelectItem>
          <SelectItem value="INACTIVE">Nonaktif</SelectItem>
          <SelectItem value="MAINTENANCE">Pemeliharaan</SelectItem>
          <SelectItem value="DEVELOPMENT">Pengembangan</SelectItem>
          <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
