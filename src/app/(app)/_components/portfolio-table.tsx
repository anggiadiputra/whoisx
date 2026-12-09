'use client'

import { Cloud, Globe, Server } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ExpiryStatusPill } from '@/components/domain-list/expiry-status-pill'
import { SelectPageHead, SelectRowCell } from '@/components/domain-list/selection-cells'
import type { DomainListItem } from '@/components/domain-list/types'
import type { DomainSelection } from '@/components/domain-list/use-paged-domain-list'
import { formatIndonesianDate } from '@/lib/utils'
import { formatRenewalPrice } from './portfolio-helpers'

export interface PortfolioViewProps {
  domains: DomainListItem[]
  canManageDomains: boolean
  canViewPrices: boolean
  selection: DomainSelection
}

// Desktop table
export function PortfolioTable({ domains, canManageDomains, canViewPrices, selection }: PortfolioViewProps) {
  return (
    <div className="hidden md:block overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {canManageDomains && <SelectPageHead selection={selection} />}
            <TableHead>Domain</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Kedaluwarsa</TableHead>
            {canViewPrices && <TableHead>Harga</TableHead>}
            <TableHead>Server</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {domains.map((domain) => (
            <TableRow key={domain.id} className={selection.isSelected(domain.id) ? 'bg-lilac/60' : ''}>
              {canManageDomains && <SelectRowCell selection={selection} id={domain.id} domain={domain.domain} />}
              {/* Wraps so a long registrar name does not push the table past the card */}
              <TableCell className="whitespace-normal">
                <div className="flex items-center space-x-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-[16px] bg-lilac">
                    <Globe className="size-5 text-violet" />
                  </div>
                  <div className="min-w-0">
                    <div className="break-all text-[15px] font-extrabold leading-snug">{domain.domain}</div>
                    {/* Registrar sits under the name (as on the Domains page) so the table fits beside the sidebar */}
                    <div className="text-sm text-muted">
                      {domain.realRegistrarName || domain.registrar || 'Registrar tidak diketahui'}
                    </div>
                    {domain.notes && (
                      <div className="text-sm text-muted truncate max-w-[200px]">
                        {domain.notes}
                      </div>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <ExpiryStatusPill daysToExpiry={domain.daysToExpiry} />
              </TableCell>
              <TableCell>
                <div className="text-sm">
                  {domain.expiryDate ? (
                    <>
                      <div className="font-medium">
                        {formatIndonesianDate(domain.expiryDate)}
                      </div>
                      <div className="text-muted">
                        {domain.daysToExpiry !== null ? (
                          `${domain.daysToExpiry} hari`
                        ) : (
                          'Tidak diketahui'
                        )}
                      </div>
                    </>
                  ) : (
                    <span className="text-muted">Tidak tersedia</span>
                  )}
                </div>
              </TableCell>
              {canViewPrices && (
                <TableCell>
                  {domain.renewalPrice ? (
                    <span className="font-medium">{formatRenewalPrice(domain.renewalPrice)}</span>
                  ) : (
                    <span className="text-muted">-</span>
                  )}
                </TableCell>
              )}
              <TableCell>
                {domain.server ? (
                  <div className="flex items-center space-x-2">
                    <div className="grid size-7 shrink-0 place-items-center rounded-full bg-mint">
                      {domain.server.serverType === 'VPS' ? (
                        <Server className="w-3 h-3 text-on-mint" />
                      ) : (
                        <Cloud className="w-3 h-3 text-on-mint" />
                      )}
                    </div>
                    <div className="text-sm">
                      <div className="font-medium">{domain.server.serverName}</div>
                      <div className="text-xs text-muted">{domain.server.provider}</div>
                    </div>
                  </div>
                ) : (
                  <span className="text-muted text-sm">Belum dipasang</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
