// Parsing of domain form fields sent to the API

export type PriceResult = { ok: true; value: number | null | undefined } | { ok: false; error: string }

/**
 * Renewal price from a request body.
 * undefined → leave unchanged, null or "" → clear, a number ≥ 0 (0 included) → set.
 */
export function parseRenewalPrice(raw: unknown): PriceResult {
  if (raw === undefined) return { ok: true, value: undefined }
  if (raw === null || raw === '') return { ok: true, value: null }
  const value = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw.trim()) : NaN
  if (!Number.isFinite(value) || value < 0) {
    return { ok: false, error: 'Harga perpanjangan harus angka 0 atau lebih' }
  }
  return { ok: true, value }
}

/** Notes from a request body: undefined → unchanged, blank → cleared */
export function parseNotes(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined
  if (typeof raw !== 'string') return null
  return raw.trim() || null
}
