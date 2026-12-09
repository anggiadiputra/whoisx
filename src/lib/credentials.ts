import type { UserRole } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { canManage } from '@/lib/permissions'
import { decryptSecret, encryptSecret, isEncrypted } from '@/lib/secret-box'

/**
 * A server or website as the API returns it: managers (ADMIN, STAFF) get the decrypted
 * password, everyone else gets no password field at all.
 */
export async function presentCredentials<T extends { password?: string | null }>(
  record: T,
  role?: UserRole | null
): Promise<T | Omit<T, 'password'>> {
  if (!canManage(role)) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...rest } = record
    return rest
  }
  return { ...record, password: await decryptSecret(record.password) }
}

/**
 * Encrypt passwords that were saved before encryption existed. Called when a list is loaded,
 * so existing rows are converted without a separate migration step.
 */
export async function encryptLegacyPasswords(
  model: 'server' | 'website',
  rows: { id: string; password?: string | null }[]
): Promise<void> {
  const legacy = rows.filter(row => row.password && !isEncrypted(row.password))
  for (const row of legacy) {
    const password = await encryptSecret(row.password)
    if (model === 'server') await prisma.server.update({ where: { id: row.id }, data: { password } })
    else await prisma.website.update({ where: { id: row.id }, data: { password } })
  }
}
