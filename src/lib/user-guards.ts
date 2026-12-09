import { UserRole, UserStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export const LAST_ADMIN_ERROR = 'Harus ada minimal satu admin aktif. Jadikan pengguna lain admin dulu.'

/** Whether a role/status value from a request body is a real enum value */
export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && value in UserRole
}

export function isUserStatus(value: unknown): value is UserStatus {
  return typeof value === 'string' && value in UserStatus
}

/**
 * True when the change would leave no ACTIVE ADMIN, which would lock everyone out of
 * Users and Settings. `next` is the user's role/status after the change, or null for a delete.
 */
export async function wouldRemoveLastAdmin(
  user: { id: string; role: UserRole; status: UserStatus },
  next: { role: UserRole; status: UserStatus } | null
): Promise<boolean> {
  const isActiveAdmin = user.role === UserRole.ADMIN && user.status === UserStatus.ACTIVE
  const staysActiveAdmin = next !== null && next.role === UserRole.ADMIN && next.status === UserStatus.ACTIVE
  if (!isActiveAdmin || staysActiveAdmin) return false

  const otherActiveAdmins = await prisma.user.count({
    where: { role: UserRole.ADMIN, status: UserStatus.ACTIVE, id: { not: user.id } },
  })
  return otherActiveAdmins === 0
}
