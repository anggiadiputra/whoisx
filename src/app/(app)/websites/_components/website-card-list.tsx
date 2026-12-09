import type { Dispatch, SetStateAction } from 'react'
import { AppWindow, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ManageMenu, type ManageAction } from '@/components/manage-menu'
import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { websiteAddress } from '@/lib/subdomain'
import { formatIndonesianDate } from '@/lib/utils'
import { getStatusBadge } from './helpers'
import { ServerLine } from './server-line'
import { WebsitesEmptyState } from './websites-empty-state'
import type { Website } from './types'

interface WebsiteCardListProps {
  /** The current page of websites */
  websites: Website[]
  /** Websites matching the filters, across all pages */
  totalCount: number
  hasFilters: boolean
  canAdd: boolean
  onAdd: () => void
  actionsFor: (website: Website) => ManageAction[]
  currentPage: number
  totalPages: number
  onPageChange: Dispatch<SetStateAction<number>>
}

/** Websites as cards with their own pagination, mobile only */
export function WebsiteCardList({
  websites,
  totalCount,
  hasFilters,
  canAdd,
  onAdd,
  actionsFor,
  currentPage,
  totalPages,
  onPageChange
}: WebsiteCardListProps) {
  return (
    <div className="md:hidden space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-extrabold tracking-[-0.02em]">Website ({totalCount})</h3>
        {canAdd && (
          <Button onClick={onAdd} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Tambah
          </Button>
        )}
      </div>

      {websites.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <WebsitesEmptyState hasFilters={hasFilters} />
          </CardContent>
        </Card>
      ) : (
        <>
          {websites.map((website) => {
            const statusBadge = getStatusBadge(website.status)

            return (
              <Card key={website.id} className="p-4">
                <div className="space-y-3">
                  {/* Website Header */}
                  <div className="flex items-start gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-[14px] bg-lilac">
                        <AppWindow className="w-4 h-4 text-violet" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-[15px] font-extrabold leading-snug break-words">{website.siteName}</h4>
                        <p className="truncate text-sm text-muted">{website.domain?.domain ? websiteAddress(website.subdomain, website.domain.domain) : 'Belum ada domain'}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <StatusPill tone={toneFromBgClass(statusBadge.color)}>{statusBadge.text}</StatusPill>
                          <div className="flex items-center space-x-1">
                            <div className={`w-2 h-2 rounded-full ${website.isLive ? 'bg-on-mint' : 'bg-muted'}`}></div>
                            <span className="text-xs text-muted">
                              {website.isLive ? 'Online' : 'Offline'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Website Details */}
                  <div className="grid grid-cols-2 gap-3 text-sm [&>div]:min-w-0 [&>div]:break-words">
                    <div className="col-span-2">
                      <span className="text-muted">Server:</span>
                      <div className="mt-1">
                        <ServerLine website={website} />
                      </div>
                    </div>

                    <div>
                      <span className="text-muted">CMS:</span>
                      <div className="mt-1 font-medium">
                        {website.cms || 'Belum diisi'}
                      </div>
                    </div>

                    <div>
                      <span className="text-muted">Dibuat:</span>
                      <div className="mt-1 font-medium">
                        {formatIndonesianDate(website.createdAt)}
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  {website.description && (
                    <div className="text-sm">
                      <span className="text-muted">Deskripsi:</span>
                      <p className="mt-1 text-ink">{website.description}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <ManageMenu actions={actionsFor(website)} />
                    <div className="text-xs text-muted">
                      #{website.id.slice(-8)}
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}

          {/* Mobile Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-muted">
                Halaman {currentPage} dari {totalPages}
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
