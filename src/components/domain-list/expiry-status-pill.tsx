import { StatusPill, toneFromBgClass } from '@/components/status-pill'
import { getExpiryStatus } from './expiry'

// "Aktif" / "Nonaktif" pill for a domain's registration
export function ExpiryStatusPill({ daysToExpiry }: { daysToExpiry: number | null }) {
  const expiryStatus = getExpiryStatus(daysToExpiry)
  return <StatusPill tone={toneFromBgClass(expiryStatus.color)}>{expiryStatus.text}</StatusPill>
}
