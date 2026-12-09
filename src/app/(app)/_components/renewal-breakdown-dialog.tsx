'use client'

import type { ReactNode } from 'react'
import { AlertTriangle, Banknote, CalendarClock, CalendarPlus, Clock, Download, Receipt, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { usePortfolioRenewalTotal, type RenewalCosts } from './renewal-costs'

function CostCard({ label, value, color, icon: Icon }: { label: string; value: ReactNode; color: string; icon: LucideIcon }) {
  return (
    <Card className="rounded-card bg-cream shadow-none">
      <CardContent className="p-4 md:p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-muted">{label}</p>
            <p className={`tabular text-2xl font-extrabold tracking-[-0.03em] ${color}`}>
              {value}
            </p>
          </div>
          <Icon className={`w-8 h-8 ${color}`} />
        </div>
      </CardContent>
    </Card>
  )
}

// Rendered inside the dialog content, so all active domains are only fetched while it is open
function PortfolioTotalCard() {
  const { total, loading } = usePortfolioRenewalTotal(true)
  return (
    <CostCard
      label="Total portofolio"
      value={loading ? 'Rp …' : `Rp ${total.toLocaleString('id-ID')}`}
      color="text-violet"
      icon={Banknote}
    />
  )
}

function BudgetRow({ label, value, className, valueColor }: { label: string; value: number; className: string; valueColor: string }) {
  return (
    <div className={`flex justify-between gap-3 rounded-2xl px-4 py-3 font-semibold ${className}`}>
      <span>{label}</span>
      <span className={`tabular shrink-0 font-extrabold ${valueColor}`}>
        Rp {value.toLocaleString('id-ID')}
      </span>
    </div>
  )
}

// "Lihat rincian pembayaran": upcoming renewal costs per window
export function RenewalBreakdownDialog({ costs }: { costs: Omit<RenewalCosts, 'total'> }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="h-10 bg-lime px-4 text-[13px] text-ink shadow-none hover:bg-white">
          <Receipt className="w-4 h-4 mr-2" />
          Lihat rincian pembayaran
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Biaya perpanjangan domain</DialogTitle>
          <DialogDescription>
            Ringkasan biaya perpanjangan domain yang akan datang
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Cost Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CostCard label="Kritis (1 hari)" value={`Rp ${costs.expiring1.toLocaleString('id-ID')}`} color="text-st-no" icon={AlertTriangle} />
            <CostCard label="Peringatan (7 hari)" value={`Rp ${costs.expiring7.toLocaleString('id-ID')}`} color="text-on-peach" icon={Clock} />
            <CostCard label="Mendatang (30 hari)" value={`Rp ${costs.expiring30.toLocaleString('id-ID')}`} color="text-st-wait" icon={CalendarClock} />
            <PortfolioTotalCard />
          </div>

          {/* Detailed Breakdown */}
          <div className="mt-6">
            <h4 className="mb-3 text-[15px] font-extrabold">Rencana anggaran</h4>
            <div className="space-y-2 text-sm">
              <BudgetRow label="Harus segera dibayar (≤1 hari):" value={costs.expiring1} className="bg-rose" valueColor="text-st-no" />
              <BudgetRow label="Minggu ini (≤7 hari):" value={costs.expiring7} className="bg-peach" valueColor="text-on-peach" />
              <BudgetRow label="Bulan ini (≤30 hari):" value={costs.expiring30} className="bg-butter" valueColor="text-st-wait" />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 mt-6">
            <Button variant="outline" className="flex-1">
              <Download className="w-4 h-4 mr-2" />
              Ekspor laporan
            </Button>
            <Button className="flex-1">
              <CalendarPlus className="w-4 h-4 mr-2" />
              Jadwalkan pembayaran
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
