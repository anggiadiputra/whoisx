import { Users, UserCheck, Shield, UserX } from 'lucide-react'
import { StatCard } from '@/components/stat-card'
import type { UserStats } from './types'

export function UserStatsCards({ stats }: { stats: UserStats }) {
  const statsCards = [
    {
      title: 'Total pengguna',
      value: stats.total,
      icon: Users,
      color: 'text-violet',
      bgColor: 'bg-lilac'
    },
    {
      title: 'Pengguna aktif',
      value: stats.active,
      icon: UserCheck,
      color: 'text-on-mint',
      bgColor: 'bg-mint'
    },
    {
      title: 'Admin',
      value: stats.admin,
      icon: Shield,
      color: 'text-on-sky',
      bgColor: 'bg-sky'
    },
    {
      title: 'Pengguna ditangguhkan',
      value: stats.suspended,
      icon: UserX,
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
