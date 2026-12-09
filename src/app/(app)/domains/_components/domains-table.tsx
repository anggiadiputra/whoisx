'use client'

import { Cloud, Server } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ManageMenu } from '@/components/manage-menu'
import { PaginationBar } from '@/components/pagination-bar'
import { ExpiryStatusPill } from '@/components/domain-list/expiry-status-pill'
import { SelectPageHead, SelectRowCell } from '@/components/domain-list/selection-cells'
import { daysLeftColor, describeDaysLeft } from '@/components/domain-list/expiry'
import { formatIndonesianDate } from '@/lib/utils'
import { NoDomainsMessage } from './no-domains-message'
import type { DomainListViewProps } from './types'

// Domains table - desktop
export function DomainsTable({ domains, canManageDomains, selection, actionsFor, onAddFirst, pagination }: DomainListViewProps) {
  return (
    <Card className="hidden md:block overflow-hidden">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {canManageDomains && <SelectPageHead selection={selection} />}
                <TableHead>Domain</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Server</TableHead>
                <TableHead>Kedaluwarsa</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.totalItems === 0 ? (
                <TableRow>
                  <TableCell colSpan={canManageDomains ? 6 : 5} className="text-center py-8">
                    <NoDomainsMessage onAdd={canManageDomains ? onAddFirst : undefined} />
                  </TableCell>
                </TableRow>
              ) : (
                domains.map((domain) => (
                  <TableRow key={domain.id} className={selection.isSelected(domain.id) ? 'bg-lilac/60' : 'hover:bg-cream'}>
                    {canManageDomains && <SelectRowCell selection={selection} id={domain.id} domain={domain.domain} />}
                    <TableCell>
                      <div className="font-medium text-ink">{domain.domain}</div>
                      <div className="text-sm text-muted">
                        {domain.realRegistrarName || domain.registrar || 'Registrar tidak diketahui'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <ExpiryStatusPill daysToExpiry={domain.daysToExpiry} />
                    </TableCell>
                    <TableCell>
                      {domain.server ? (
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 bg-mint rounded-lg flex items-center justify-center">
                            {domain.server.serverType === 'VPS' ? (
                              <Server className="w-3 h-3 text-on-mint" />
                            ) : (
                              <Cloud className="w-3 h-3 text-on-mint" />
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-medium">{domain.server.serverName}</div>
                            <div className="text-xs text-muted">{domain.server.provider}</div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted text-sm">Belum dipasang</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-ink">
                        {domain.expiryDate ? formatIndonesianDate(domain.expiryDate) : 'Tidak diketahui'}
                      </div>
                      {describeDaysLeft(domain.daysToExpiry) && (
                        <div className={`text-sm ${daysLeftColor(domain.daysToExpiry)}`}>
                          {describeDaysLeft(domain.daysToExpiry)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <ManageMenu actions={actionsFor(domain)} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <PaginationBar {...pagination} itemLabel="domain" className="px-6 py-4 border-t" />
      </CardContent>
    </Card>
  )
}
