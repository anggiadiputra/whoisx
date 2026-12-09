import { AppWindow } from 'lucide-react'

/** Shown in the table and the mobile list when no website matches */
export function WebsitesEmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center text-muted">
      <AppWindow className="w-12 h-12 mb-4 opacity-50" />
      <p className="text-lg font-medium mb-2">Nggak ada website yang ditemukan</p>
      <p className="text-sm">
        {hasFilters
          ? 'Coba ubah kata kunci atau filternya'
          : 'Yuk, tambah website pertamamu'
        }
      </p>
    </div>
  )
}
