import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/permissions'
import { prisma } from '@/lib/prisma'
import { Prisma, UserStatus } from '@prisma/client'
import { ActivityLogger } from '@/lib/activity-logger'
import { isUserRole, isUserStatus } from '@/lib/user-guards'
import bcrypt from 'bcryptjs'

// GET /api/users - List all users with optional filtering
// Columns the user list may be sorted by
const USER_SORT_FIELDS = ['createdAt', 'name', 'email', 'role', 'status', 'lastLoginAt'] as const

export async function GET(request: NextRequest) {
  try {
    // Only ADMIN can view users
    const { error: authError } = await requireAdmin()
    if (authError) {
      return authError
    }

    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const sortBy = searchParams.get('sortBy') || 'createdAt'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    
    const where: Prisma.UserWhereInput = {}
    
    if (isUserRole(role)) {
      where.role = role
    }
    
    if (isUserStatus(status)) {
      where.status = status
    }
    
    // SQLite/D1 LIKE is already case-insensitive for ASCII; Prisma rejects `mode` on SQLite
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } }
      ]
    }
    
    const sortField = USER_SORT_FIELDS.includes(sortBy as typeof USER_SORT_FIELDS[number]) ? sortBy : 'createdAt'
    const orderBy = { [sortField]: sortOrder === 'asc' ? 'asc' : 'desc' } as Prisma.UserOrderByWithRelationInput
    
    const users = await prisma.user.findMany({
      where,
      orderBy,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        emailVerified: true,
        _count: {
          select: {
            sessions: true
          }
        }
      }
    })

    // Calculate stats
    const totalUsers = await prisma.user.count()
    const activeUsers = await prisma.user.count({
      where: { status: 'ACTIVE' }
    })
    const adminUsers = await prisma.user.count({
      where: { role: 'ADMIN' }
    })
    const staffUsers = await prisma.user.count({
      where: { role: 'STAFF' }
    })
    const financeUsers = await prisma.user.count({
      where: { role: 'FINANCE' }
    })
    const suspendedUsers = await prisma.user.count({
      where: { status: 'SUSPENDED' }
    })

    const stats = {
      total: totalUsers,
      active: activeUsers,
      admin: adminUsers,
      staff: staffUsers,
      finance: financeUsers,
      suspended: suspendedUsers
    }

    return NextResponse.json({
      success: true,
      users,
      stats
    })

  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json(
      { success: false, error: 'Gagal memproses permintaan. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}

// POST /api/users - Create new user
export async function POST(request: NextRequest) {
  try {
    // Only ADMIN can create users
    const { session, error: authError } = await requireAdmin()
    if (authError) {
      return authError
    }

    const body = await request.json()
    const { name, role, status, password } = body
    // Sign-in looks emails up in lower case, so store them that way
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''

    // Validation
    if (!name || !email || !role || !password) {
      return NextResponse.json(
        { success: false, error: 'Nama, email, peran, dan kata sandi wajib diisi' },
        { status: 400 }
      )
    }

    if (!isUserRole(role) || (status !== undefined && !isUserStatus(status))) {
      return NextResponse.json({ success: false, error: 'Peran atau status tidak valid' }, { status: 400 })
    }

    if (typeof password !== 'string' || password.length < 6) {
      return NextResponse.json({ success: false, error: 'Kata sandi minimal 6 karakter' }, { status: 400 })
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'Email sudah ada' },
        { status: 400 }
      )
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        role,
        status: isUserStatus(status) ? status : UserStatus.ACTIVE,
        passwordHash
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true
      }
    })

    await ActivityLogger.userCreated(session.user.id, user.email, user.id)

    return NextResponse.json({
      success: true,
      user
    })

  } catch (error) {
    console.error('❌ Error creating user:', error)
    return NextResponse.json(
      { success: false, error: 'Gagal memproses permintaan. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}
