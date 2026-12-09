import { Server, Cloud } from 'lucide-react'
import { hostingOf, serverTypeLabel } from './helpers'
import type { Website } from './types'

export function ServerLine({ website }: { website: Website }) {
  const { server, inherited } = hostingOf(website)
  if (!server) return <span className="text-sm text-muted">Belum ada server</span>
  const Icon = server.serverType === 'VPS' ? Server : Cloud
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-sm text-ink">
        <Icon className="size-3.5 shrink-0 text-violet" />
        <span className="truncate">{server.serverName}</span>
      </div>
      <div className="text-xs text-muted">
        {serverTypeLabel(server.serverType)}{inherited && ' · ikut domain'}
      </div>
    </div>
  )
}
