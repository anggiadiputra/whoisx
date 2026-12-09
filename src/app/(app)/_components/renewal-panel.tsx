'use client'

import { Wallet } from 'lucide-react'
import { RenewalBreakdownDialog } from './renewal-breakdown-dialog'
import type { RenewalCosts } from './renewal-costs'

// "Jumlah Bayar": renewal costs due within 30 days (only for roles that may see prices)
export function RenewalPanel({ costs }: { costs: Omit<RenewalCosts, 'total'> }) {
  return (
    <section className="relative overflow-hidden rounded-hero bg-ink p-5 text-white md:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 size-64 rounded-full border-[28px] border-violet/40 md:-right-16 md:-top-20" />
      <div className="relative space-y-5">
        <h2 className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-bold">
          <Wallet className="size-4 text-lime" />
          Jumlah Bayar
        </h2>
        {/* Total Finance Payment */}
        <div>
          <p className="tabular break-words text-[40px] font-extrabold leading-none tracking-[-0.05em] text-lime">
            Rp {costs.expiring30.toLocaleString('id-ID')}
          </p>
          <p className="mt-2 text-lg font-extrabold leading-tight">
            Total yang perlu dibayar<br />
            <span className="text-white/60">Perpanjangan domain (30 hari)</span>
          </p>
        </div>

        {/* Detailed Breakdown Modal */}
        <RenewalBreakdownDialog costs={costs} />
      </div>
    </section>
  )
}
