import { describe, expect, it, vi } from 'vitest'
import { decryptSecret, encryptSecret, isEncrypted } from '@/lib/secret-box'

describe('secret-box', () => {
  it('round-trips a password and never stores it in clear', async () => {
    const stored = await encryptSecret('s3cret-pass!', 'kunci-a')
    expect(stored).toMatch(/^enc:v1:/)
    expect(stored).not.toContain('s3cret')
    expect(await decryptSecret(stored, 'kunci-a')).toBe('s3cret-pass!')
  })

  it('uses a fresh IV each time', async () => {
    const a = await encryptSecret('sama', 'kunci-a')
    const b = await encryptSecret('sama', 'kunci-a')
    expect(a).not.toBe(b)
  })

  it('passes legacy plaintext and empty values through', async () => {
    expect(await decryptSecret('lama-tanpa-enkripsi', 'kunci-a')).toBe('lama-tanpa-enkripsi')
    expect(await decryptSecret(null, 'kunci-a')).toBeNull()
    expect(await encryptSecret('', 'kunci-a')).toBeNull()
    expect(isEncrypted('lama')).toBe(false)
  })

  it('does not double-encrypt', async () => {
    const stored = await encryptSecret('x', 'kunci-a')
    expect(await encryptSecret(stored, 'kunci-a')).toBe(stored)
  })

  it('returns null (not garbage) when the secret changed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const stored = await encryptSecret('x', 'kunci-a')
    expect(await decryptSecret(stored, 'kunci-b')).toBeNull()
  })
})
