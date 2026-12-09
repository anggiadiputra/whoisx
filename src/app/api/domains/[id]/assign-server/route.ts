import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ActivityLogger } from '@/lib/activity-logger'
import { requireManager } from '@/lib/permissions'

// POST /api/domains/[id]/assign-server - Assign domain to server
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only ADMIN and STAFF can assign domains
    const { session, error: authError } = await requireManager()
    if (authError) {
      return authError
    }

    const { id } = await params
    const body = await request.json()
    const { serverId } = body

    // Validate serverId
    if (!serverId) {
      return NextResponse.json({ error: 'Server wajib dipilih' }, { status: 400 })
    }

    // Check if domain exists
    const domain = await prisma.domain.findUnique({
      where: { id }
    })

    if (!domain) {
      return NextResponse.json({ error: 'Domain tidak ditemukan' }, { status: 404 })
    }

    // Check if server exists
    const server = await prisma.server.findUnique({
      where: { id: serverId }
    })

    if (!server) {
      return NextResponse.json({ error: 'Server tidak ditemukan' }, { status: 404 })
    }

    // Check if domain is already assigned to this server
    if (domain.serverId === serverId) {
      return NextResponse.json({ 
        error: 'Domain sudah dipasang ke server ini' 
      }, { status: 400 })
    }

    // Assign domain to server
    const updatedDomain = await prisma.domain.update({
      where: { id },
      data: { serverId },
      include: {
        server: {
          select: {
            id: true,
            serverName: true,
            provider: true,
            serverType: true
          }
        }
      }
    })

    await ActivityLogger.domainUpdated(session.user.id, updatedDomain.domain, updatedDomain.id)

    return NextResponse.json({
      success: true,
      message: `Domain "${domain.domain}" dipasang ke server "${server.serverName}"`,
      domain: updatedDomain
    })

  } catch (error) {
    console.error('❌ Error assigning domain to server:', error)
    return NextResponse.json(
      { error: 'Gagal memasang domain ke server. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}

// DELETE /api/domains/[id]/assign-server - Unassign domain from server
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only ADMIN and STAFF can unassign domains
    const { session, error: authError } = await requireManager()
    if (authError) {
      return authError
    }

    const { id } = await params

    // Check if domain exists
    const domain = await prisma.domain.findUnique({
      where: { id },
      include: {
        server: {
          select: {
            serverName: true
          }
        }
      }
    })

    if (!domain) {
      return NextResponse.json({ error: 'Domain tidak ditemukan' }, { status: 404 })
    }

    // Check if domain is assigned to any server
    if (!domain.serverId) {
      return NextResponse.json({ 
        error: 'Domain belum dipasang ke server mana pun' 
      }, { status: 400 })
    }

    // Unassign domain from server
    const updatedDomain = await prisma.domain.update({
      where: { id },
      data: { serverId: null }
    })

    await ActivityLogger.domainUpdated(session.user.id, updatedDomain.domain, updatedDomain.id)

    return NextResponse.json({
      success: true,
      message: `Domain "${domain.domain}" dilepas dari server "${domain.server?.serverName}"`,
      domain: updatedDomain
    })

  } catch (error) {
    console.error('❌ Error unassigning domain from server:', error)
    return NextResponse.json(
      { error: 'Gagal melepas domain dari server. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}
