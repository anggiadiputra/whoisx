'use client'

import { Eye, Globe, Server } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { ManageMenu } from '@/components/manage-menu'
import { ExpiryStatusPill } from '@/components/domain-list/expiry-status-pill'
import { SelectDomainCheckbox } from '@/components/domain-list/selection-cells'
import type { DomainListItem } from '@/components/domain-list/types'
import { formatIndonesianDate } from '@/lib/utils'
import { formatRenewalPrice } from './portfolio-helpers'
import type { PortfolioViewProps } from './portfolio-table'

interface PortfolioMobileListProps extends PortfolioViewProps {
  onViewWhois: (domain: DomainListItem) => void
  onManage: () => void
}

// Mobile card view
export function PortfolioMobileList({ domains, canManageDomains, canViewPrices, selection, onViewWhois, onManage }: PortfolioMobileListProps) {
  return (
    <div className="md:hidden space-y-4">
      {domains.map((domain) => (
        <Card key={domain.id} className="rounded-card border-2 border-sand p-4 shadow-none">
          <div className="space-y-3">
            {/* Header */}
            <div className="flex items-start gap-3">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                {canManageDomains && <SelectDomainCheckbox selection={selection} id={domain.id} domain={domain.domain} />}
                <div className="grid size-11 shrink-0 place-items-center rounded-[16px] bg-lilac">
                  <Globe className="size-5 text-violet" />
                </div>
                <div className="min-w-0">
                  <div className="break-all text-[15px] font-extrabold leading-snug">{domain.domain}</div>
                  {domain.notes && (
                    <div className="truncate text-sm text-muted">
                      {domain.notes}
                    </div>
                  )}
                  <div className="mt-1.5 flex">
                    <ExpiryStatusPill daysToExpiry={domain.daysToExpiry} />
                  </div>
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-3 text-sm [&>div]:min-w-0 [&>div]:break-words">
              <div>
                <span className="text-muted">Kedaluwarsa:</span>
                <div className="font-medium">
                  {domain.expiryDate ? formatIndonesianDate(domain.expiryDate) : '–'}
                </div>
              </div>
              {canViewPrices && (
                <div>
                  <span className="text-muted">Harga:</span>
                  <div className="font-medium">
                    {domain.renewalPrice ? formatRenewalPrice(domain.renewalPrice) : '–'}
                  </div>
                </div>
              )}
              <div>
                <span className="text-muted">Registrar:</span>
                <div className="font-medium">
                  {domain.realRegistrarName || domain.registrar || 'Tidak diketahui'}
                </div>
              </div>
              <div>
                <span className="text-muted">Server:</span>
                <div className="font-medium">
                  {domain.server ? (
                    <div className="flex items-center space-x-1">
                      <Server className="w-3 h-3 text-muted" />
                      <span>{domain.server.serverName}</span>
                    </div>
                  ) : (
                    <span className="text-muted">Belum dipasang</span>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-2 pt-2 border-t">
              <ManageMenu
                actions={[
                  { label: 'Lihat WHOIS', icon: Eye, onSelect: () => onViewWhois(domain) },
                  ...(canManageDomains ? [{ label: 'Kelola di Domain', icon: Globe, onSelect: onManage }] : []),
                ]}
              />
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
