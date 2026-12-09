import { Globe, Monitor, MonitorOff } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { ManageMenu, type ManageAction } from '@/components/manage-menu'
import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { websiteAddress } from '@/lib/subdomain'
import { getStatusBadge } from './helpers'
import { ServerLine } from './server-line'
import { WebsitesEmptyState } from './websites-empty-state'
import type { Website } from './types'

interface WebsitesTableProps {
  websites: Website[]
  hasFilters: boolean
  actionsFor: (website: Website) => ManageAction[]
}

/** Websites table, desktop only */
export function WebsitesTable({ websites, hasFilters, actionsFor }: WebsitesTableProps) {
  return (
    <Card className="hidden md:block overflow-hidden">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama situs</TableHead>
                <TableHead>Domain</TableHead>
                <TableHead>Server</TableHead>
                <TableHead>CMS</TableHead>
                <TableHead>Status</TableHead>
                {/* Hidden on narrow desktops so the Server column fits without scrolling */}
                <TableHead className="hidden xl:table-cell">Dibuat</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {websites.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <WebsitesEmptyState hasFilters={hasFilters} />
                  </TableCell>
                </TableRow>
              ) : (
                websites.map((website) => {
                  const statusBadge = getStatusBadge(website.status)
                  return (
                    <TableRow key={website.id}>
                      <TableCell>
                        <div className="font-medium">{website.siteName}</div>
                        {website.description && (
                          <div className="text-sm text-muted truncate max-w-48">
                            {website.description}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-violet" />
                          <span className="font-mono text-sm">{websiteAddress(website.subdomain, website.domain.domain)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <ServerLine website={website} />
                      </TableCell>
                      <TableCell>
                        {website.cms ? (
                          <Badge variant="outline" className="text-xs">
                            {website.cms}
                          </Badge>
                        ) : (
                          <span className="text-muted text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusPill tone={toneFromBgClass(statusBadge.color)}>{statusBadge.text}</StatusPill>
                        <div className={`mt-1 flex items-center gap-1 text-sm ${website.isLive ? 'text-on-mint' : 'text-st-no'}`}>
                          {website.isLive ? <Monitor className="w-3.5 h-3.5" /> : <MonitorOff className="w-3.5 h-3.5" />}
                          {website.isLive ? 'Online' : 'Offline'}
                        </div>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        <div className="text-sm text-muted">
                          {new Date(website.createdAt).toLocaleDateString('id-ID')}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <ManageMenu actions={actionsFor(website)} />
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
