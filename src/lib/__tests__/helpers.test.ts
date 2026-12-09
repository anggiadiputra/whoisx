import { describe, expect, it } from 'vitest'
import { parseNotes, parseRenewalPrice } from '@/lib/domain-input'
import { normalizeSubdomain, websiteAddress } from '@/lib/subdomain'
import { cronAuthToken, isValidCronRequest } from '@/lib/cron-auth'
import { runBatch } from '@/lib/run-batch'

describe('parseRenewalPrice', () => {
  it('keeps "not sent", "cleared" and zero apart', () => {
    expect(parseRenewalPrice(undefined)).toEqual({ ok: true, value: undefined })
    expect(parseRenewalPrice('')).toEqual({ ok: true, value: null })
    expect(parseRenewalPrice(null)).toEqual({ ok: true, value: null })
    expect(parseRenewalPrice(0)).toEqual({ ok: true, value: 0 })
    expect(parseRenewalPrice(' 150000 ')).toEqual({ ok: true, value: 150000 })
  })

  it('rejects negative and non-numeric prices', () => {
    expect(parseRenewalPrice(-1).ok).toBe(false)
    expect(parseRenewalPrice('abc').ok).toBe(false)
  })

  it('trims notes', () => {
    expect(parseNotes(undefined)).toBeUndefined()
    expect(parseNotes('  ')).toBeNull()
    expect(parseNotes(' catatan ')).toBe('catatan')
  })
})

describe('normalizeSubdomain', () => {
  it('accepts labels, full addresses and the root', () => {
    expect(normalizeSubdomain('Blog', 'contoh.com')).toEqual({ ok: true, value: 'blog' })
    expect(normalizeSubdomain('toko.contoh.com', 'contoh.com')).toEqual({ ok: true, value: 'toko' })
    expect(normalizeSubdomain('@', 'contoh.com')).toEqual({ ok: true, value: '' })
    expect(normalizeSubdomain('contoh.com', 'contoh.com')).toEqual({ ok: true, value: '' })
  })

  it('rejects invalid labels', () => {
    expect(normalizeSubdomain('blog saya', 'contoh.com').ok).toBe(false)
    expect(normalizeSubdomain('-blog', 'contoh.com').ok).toBe(false)
  })

  it('builds the address', () => {
    expect(websiteAddress('blog', 'contoh.com')).toBe('blog.contoh.com')
    expect(websiteAddress('', 'contoh.com')).toBe('contoh.com')
  })
})

describe('cron auth', () => {
  it('accepts only the token derived from the same secret', async () => {
    const header = `Bearer ${await cronAuthToken('rahasia')}`
    expect(await isValidCronRequest(header, 'rahasia')).toBe(true)
    expect(await isValidCronRequest(header, 'lain')).toBe(false)
    expect(await isValidCronRequest(null, 'rahasia')).toBe(false)
    expect(await isValidCronRequest(header, undefined)).toBe(false)
  })
})

describe('runBatch', () => {
  it('keeps result order, limits concurrency and reports progress', async () => {
    let running = 0
    let peak = 0
    const progress: number[] = []
    const results = await runBatch(
      [1, 2, 3, 4, 5],
      async n => {
        running++
        peak = Math.max(peak, running)
        await new Promise(resolve => setTimeout(resolve, 5))
        running--
        if (n === 3) throw new Error('gagal')
        return n * 2
      },
      { concurrency: 2, onProgress: done => progress.push(done) }
    )
    expect(peak).toBe(2)
    expect(progress).toEqual([1, 2, 3, 4, 5])
    expect(results.map(r => (r.status === 'fulfilled' ? r.value : 'x'))).toEqual([2, 4, 'x', 8, 10])
  })
})
