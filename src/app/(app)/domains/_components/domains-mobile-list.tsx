'use client'

import { Cloud, Globe, Server } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { ManageMenu } from '@/components/manage-menu'
import { PaginationBar } from '@/components/pagination-bar'
import { ExpiryStatusPill } from '@/components/domain-list/expiry-status-pill'
import { SelectDomainCheckbox } from '@/components/domain-list/selection-cells'
import { formatIndonesianDate } from '@/lib/utils'
import { NoDomainsMessage } from './no-domains-message'
import type { DomainListViewProps } from './types'

// Domain cards - mobile
export function DomainsMobileList({ domains, canManageDomains, selection, actionsFor, onAddFirst, pagination }: DomainListViewProps) {
  return (
    <div className="md:hidden space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-extrabold tracking-[-0.02em]">Domain ({pagination.totalItems})</h3>
      </div>

      {pagination.totalItems === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <NoDomainsMessage onAdd={canManageDomains ? onAddFirst : undefined} />
          </CardContent>
        </Card>
      ) : (
        <>
          {domains.map((domain) => (
            <Card key={domain.id} className="p-4">
              <div className="space-y-3">
                {/* Domain Header */}
                <div className="flex items-start gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    {canManageDomains && <SelectDomainCheckbox selection={selection} id={domain.id} domain={domain.domain} />}
                    <div className="grid size-9 shrink-0 place-items-center rounded-[14px] bg-lilac">
                      <Globe className="w-4 h-4 text-violet" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="break-all text-[15px] font-extrabold leading-snug">{domain.domain}</h4>
                      <p className="truncate text-sm text-muted">{domain.realRegistrarName || domain.registrar || 'Tidak diketahui'}</p>
                      <div className="mt-1.5 flex">
                        <ExpiryStatusPill daysToExpiry={domain.daysToExpiry} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Domain Details */}
                <div className="grid grid-cols-2 gap-3 text-sm [&>div]:min-w-0 [&>div]:break-words">
                  <div>
                    <span className="text-muted">Server:</span>
                    <div className="mt-1">
                      {domain.server ? (
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-mint rounded-lg flex items-center justify-center">
                            {domain.server.serverType === 'VPS' ? (
                              <Server className="w-2 h-2 text-on-mint" />
                            ) : (
                              <Cloud className="w-2 h-2 text-on-mint" />
                            )}
                          </div>
                          <div>
                            <div className="text-xs font-medium">{domain.server.serverName}</div>
                            <div className="text-xs text-muted">{domain.server.provider}</div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted text-xs">Belum dipasang</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-muted">Sisa waktu:</span>
                    <div className="mt-1 font-medium">
                      {domain.daysToExpiry !== null ? `${domain.daysToExpiry} hari` : '–'}
                    </div>
                  </div>

                  <div>
                    <span className="text-muted">Tanggal kedaluwarsa:</span>
                    <div className="mt-1 font-medium">
                      {formatIndonesianDate(domain.expiryDate)}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-2 border-t">
                  <ManageMenu actions={actionsFor(domain)} />
                  <div className="text-xs text-muted">
                    #{domain.id.slice(-8)}
                  </div>
                </div>
              </div>
            </Card>
          ))}

          <PaginationBar {...pagination} itemLabel="domain" className="mt-6" />
        </>
      )}
    </div>
  )
}
