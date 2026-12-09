import { Activity, AppWindow, Monitor, MonitorOff } from 'lucide-react'
import { StatCard } from '@/components/stat-card'
import type { WebsiteStats } from './types'

export function WebsiteStatsCards({ stats }: { stats: WebsiteStats }) {
  const statsCards = [
    {
      title: 'Total website',
      value: stats.total,
      icon: AppWindow,
      color: 'text-violet',
      bgColor: 'bg-lilac'
    },
    {
      title: 'Website aktif',
      value: stats.active,
      icon: Activity,
      color: 'text-on-mint',
      bgColor: 'bg-mint'
    },
    {
      title: 'Situs online',
      value: stats.live,
      icon: Monitor,
      color: 'text-on-sky',
      bgColor: 'bg-sky'
    },
    {
      title: 'Situs offline',
      value: stats.offline,
      icon: MonitorOff,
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
