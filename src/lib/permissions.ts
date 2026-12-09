import { getServerSession, Session } from 'next-auth'
import { NextResponse } from 'next/server'
import { UserRole } from '@prisma/client'
import authOptions from '@/lib/auth'

// Roles allowed to modify domains, servers and websites (FINANCE is read-only)
const MANAGER_ROLES: UserRole[] = [UserRole.ADMIN, UserRole.STAFF]

export function canManage(role?: UserRole | null): boolean {
  return !!role && MANAGER_ROLES.includes(role)
}

/**
 * Resolve the session for a read endpoint. The middleware only decodes the cookie;
 * getServerSession also re-reads the account, so suspended or deleted users are refused here.
 */
export async function requireSession(): Promise<
  { session: Session; error?: undefined } | { session?: undefined; error: NextResponse }
> {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    return { error: NextResponse.json({ success: false, error: 'Kamu perlu masuk dulu' }, { status: 401 }) }
  }

  return { session }
}

/**
 * Resolve the session for a write endpoint.
 * Returns either the session or a ready-to-return 401/403 response.
 */
export async function requireManager(): Promise<
  { session: Session; error?: undefined } | { session?: undefined; error: NextResponse }
> {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    return { error: NextResponse.json({ success: false, error: 'Kamu perlu masuk dulu' }, { status: 401 }) }
  }

  if (!canManage(session.user.role)) {
    return { error: NextResponse.json({ success: false, error: 'Kamu nggak punya akses untuk ini' }, { status: 403 }) }
  }

  return { session }
}

/**
 * Resolve the session for an admin-only endpoint (users, settings, deleting servers and websites).
 */
export async function requireAdmin(): Promise<
  { session: Session; error?: undefined } | { session?: undefined; error: NextResponse }
> {
  const { session, error } = await requireSession()
  if (error) return { error }

  if (session.user.role !== UserRole.ADMIN) {
    return { error: NextResponse.json({ success: false, error: 'Kamu nggak punya akses untuk ini' }, { status: 403 }) }
  }

  return { session }
}

// API responses contain per-user, authenticated data and must never be stored by shared caches
export const PRIVATE_CACHE_CONTROL = 'private, no-store'
