import { Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'

// Empty state shared by the desktop table and the mobile list
export function NoDomainsMessage({ onAdd }: { onAdd?: () => void }) {
  return (
    <div className="flex flex-col items-center space-y-2">
      <Globe className="w-8 h-8 text-muted" />
      <p className="text-muted">Tidak ada domain</p>
      {onAdd && (
        <Button onClick={onAdd} size="sm">
          Tambah domain pertama
        </Button>
      )}
    </div>
  )
}
