import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PortfolioEmptyStateProps {
  // A search or filter is active, so the list may only look empty
  filtered: boolean
  // Shown only without a search or filter
  onAdd?: () => void
}

export function PortfolioEmptyState({ filtered, onAdd }: PortfolioEmptyStateProps) {
  return (
    <div className="flex items-center gap-4 rounded-card border-2 border-dashed border-ink/15 p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-[16px] bg-cream text-2xl" aria-hidden="true">🌤️</span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-extrabold">Tidak ada domain</p>
        <p className="text-[13px] font-medium text-muted">
          {filtered ? 'Coba ubah pencarian atau filternya' : 'Yuk, tambah domain pertama kamu'}
        </p>
      </div>
      {onAdd && !filtered && (
        <Button size="icon" className="shrink-0" onClick={onAdd} aria-label="Tambah domain">
          <Plus className="size-5" strokeWidth={2.6} />
        </Button>
      )}
    </div>
  )
}
