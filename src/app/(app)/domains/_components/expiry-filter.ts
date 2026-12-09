import type { ExpiryWindow } from '@/hooks/use-domain-list'

// Filter tabs on the Domains page ('good' has no tab yet but is still understood)
export type ExpiryFilter = 'critical' | 'warning' | 'attention' | 'good'

// Same windows as the stat cards: still active and expiring within N days, or more than 30 days away
export function expiryWindowFor(filter: ExpiryFilter | null): ExpiryWindow {
  switch (filter) {
    case 'critical': return { within: 1 }
    case 'warning': return { within: 7 }
    case 'attention': return { within: 30 }
    case 'good': return { after: 30 }
    default: return null
  }
}
