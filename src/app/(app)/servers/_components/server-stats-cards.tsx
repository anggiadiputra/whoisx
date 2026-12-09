import { Server, Activity, CalendarClock, CalendarX } from 'lucide-react'

import { StatCard } from '@/components/stat-card'
import type { ServerStats } from './types'

export function ServerStatsCards({ stats }: { stats: ServerStats }) {
  // Stats cards configuration
  const statsCards = [
    {
      title: 'Total server',
      value: stats.total,
      icon: Server,
      color: 'text-violet',
      bgColor: 'bg-lilac'
    },
    {
      title: 'Server aktif',
      value: stats.active,
      icon: Activity,
      color: 'text-on-mint',
      bgColor: 'bg-mint'
    },
    {
      title: 'Segera kedaluwarsa (30 hari)',
      value: stats.expiring30,
      icon: CalendarClock,
      color: 'text-on-peach',
      bgColor: 'bg-peach'
    },
    {
      title: 'Server kedaluwarsa',
      value: stats.expired,
      icon: CalendarX,
      color: 'text-st-no',
      bgColor: 'bg-rose'
    }
  ]

  return (
    <div className="grid grid-cols-2 gap-4 lg:gap-5 xl:grid-cols-4">
      {statsCards.map((card, index) => (
        <StatCard key={index} title={card.title} value={card.value} icon={card.icon} color={card.color} bgColor={card.bgColor} />
      ))}
    </div>
  )
}
