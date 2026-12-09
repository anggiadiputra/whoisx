import { AlertTriangle, CalendarClock, Globe, ShoppingCart } from 'lucide-react'
import { StatCard } from '@/components/stat-card'
import type { DomainListStats } from '@/hooks/use-domain-list'

// Counts cover every domain, whatever the search or filter
export function DomainStatsCards({ stats }: { stats: DomainListStats }) {
  const statsCards = [
    {
      title: 'Total domain',
      value: stats.total,
      icon: Globe,
      color: 'text-violet',
      bgColor: 'bg-lilac'
    },
    {
      title: 'Bisa dipesan',
      value: stats.noExpiry,
      icon: ShoppingCart,
      color: 'text-on-sky',
      bgColor: 'bg-sky'
    },
    {
      title: 'Kedaluwarsa ≤30 hari',
      value: stats.expiring30,
      icon: CalendarClock,
      color: 'text-on-peach',
      bgColor: 'bg-peach'
    },
    {
      title: 'Kedaluwarsa ≤1 hari',
      value: stats.expiring1,
      icon: AlertTriangle,
      color: 'text-st-no',
      bgColor: 'bg-rose'
    }
  ]

  return (
    <div className="grid grid-cols-2 gap-4 lg:gap-5 xl:grid-cols-4 mb-8">
      {statsCards.map((card, index) => (
        <StatCard key={index} title={card.title} value={card.value} icon={card.icon} color={card.color} bgColor={card.bgColor} />
      ))}
    </div>
  )
}
