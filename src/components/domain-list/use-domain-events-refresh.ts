'use client'

import { useEffect } from 'react'

// Refresh when the WHOIS detail modal updates or deletes a domain (it broadcasts window events)
export function useDomainEventsRefresh(enabled: boolean, refresh: () => void) {
  useEffect(() => {
    if (!enabled) return

    const handleChange = () => refresh()
    window.addEventListener('domainUpdated', handleChange)
    window.addEventListener('domainDeleted', handleChange)

    return () => {
      window.removeEventListener('domainUpdated', handleChange)
      window.removeEventListener('domainDeleted', handleChange)
    }
  }, [enabled, refresh])
}
