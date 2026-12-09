import { Search, Filter } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface UserFiltersProps {
  searchTerm: string
  onSearchChange: (value: string) => void
  filterRole: string
  onRoleChange: (value: string) => void
  filterStatus: string
  onStatusChange: (value: string) => void
}

export function UserFilters({
  searchTerm,
  onSearchChange,
  filterRole,
  onRoleChange,
  filterStatus,
  onStatusChange,
}: UserFiltersProps) {
  return (
    <Card className="mb-6">
      <CardContent className="p-5 md:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input
                placeholder="Cari pengguna dari nama atau email…"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-11"
              />
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Select value={filterRole || 'none'} onValueChange={onRoleChange}>
              <SelectTrigger className="w-full whitespace-nowrap sm:flex-1 lg:w-auto lg:min-w-[190px] lg:flex-none">
                <Filter className="w-4 h-4 shrink-0 text-muted" />
                <SelectValue placeholder="Peran" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Semua peran</SelectItem>
                <SelectItem value="ADMIN">Admin</SelectItem>
                <SelectItem value="STAFF">Staf</SelectItem>
                <SelectItem value="FINANCE">Keuangan</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterStatus || 'none'} onValueChange={onStatusChange}>
              <SelectTrigger className="w-full whitespace-nowrap sm:flex-1 lg:w-auto lg:min-w-[190px] lg:flex-none">
                <Filter className="w-4 h-4 shrink-0 text-muted" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Semua status</SelectItem>
                <SelectItem value="ACTIVE">Aktif</SelectItem>
                <SelectItem value="INACTIVE">Nonaktif</SelectItem>
                <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
