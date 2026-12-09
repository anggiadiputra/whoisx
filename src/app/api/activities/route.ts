import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { ActivityType, Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import authOptions from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Kamu perlu masuk dulu' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '10') || 10, 1), 100)
    const type = searchParams.get('type')

    const where: Prisma.ActivityWhereInput = {}
    if (type && type in ActivityType) {
      where.type = type as ActivityType
    }

    const activities = await prisma.activity.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    })

    return NextResponse.json({ activities })
  } catch (error) {
    console.error('Error fetching activities:', error)
    return NextResponse.json({ error: 'Gagal memproses permintaan. Coba lagi, ya.' }, { status: 500 })
  }
}

// Entries are written by the API routes themselves (src/lib/activity-logger.ts); there is no
// POST here, so the log can't be filled with made-up entries from the browser.
