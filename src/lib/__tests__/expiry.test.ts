import { describe, expect, it } from 'vitest'
import { daysUntil } from '@/lib/expiry'

describe('daysUntil (WIB calendar days)', () => {
  // 10 Dec 2026, 09:00 WIB
  const now = new Date('2026-12-10T02:00:00Z')

  it('counts today, tomorrow and yesterday', () => {
    expect(daysUntil(new Date('2026-12-10T16:59:00Z'), now)).toBe(0) // 23:59 WIB today
    expect(daysUntil(new Date('2026-12-10T17:00:00Z'), now)).toBe(1) // 00:00 WIB tomorrow
    expect(daysUntil(new Date('2026-12-09T10:00:00Z'), now)).toBe(-1)
  })

  it('uses WIB, not UTC, to decide the day', () => {
    // 00:30 WIB on 11 Dec is still 10 Dec in UTC
    const justAfterMidnightWib = new Date('2026-12-10T17:30:00Z')
    expect(daysUntil(new Date('2026-12-11T05:00:00Z'), justAfterMidnightWib)).toBe(0)
  })

  it('handles missing and invalid dates', () => {
    expect(daysUntil(null, now)).toBeNull()
    expect(daysUntil('not a date', now)).toBeNull()
    expect(daysUntil('2027-12-10T02:00:00Z', now)).toBe(365)
  })
})
