import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { presentCredentials } from '@/lib/credentials'
import { encryptSecret } from '@/lib/secret-box'
import { ActivityLogger } from '@/lib/activity-logger'
import { ServerType, ServerStatus } from '@prisma/client'
import { PRIVATE_CACHE_CONTROL, requireManager, requireAdmin } from '@/lib/permissions'
import { daysUntil } from '@/lib/expiry'

// GET /api/servers/[id] - Get server details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Kamu perlu masuk dulu' }, { status: 401 })
    }

    const { id } = await params

    const server = await prisma.server.findUnique({
      where: { id }
    })

    if (!server) {
      return NextResponse.json({ error: 'Server tidak ditemukan' }, { status: 404 })
    }

    // Calculate days to expiry
    const daysToExpiry = daysUntil(server.expiryDate)

    return NextResponse.json({
      success: true,
      server: {
        ...(await presentCredentials(server, session.user.role)),
        daysToExpiry,
        uptimePercent: server.uptimePercent ? Number(server.uptimePercent) : null
      }
    }, { headers: { 'Cache-Control': PRIVATE_CACHE_CONTROL } })

  } catch (error) {
    console.error('❌ Error fetching server:', error)
    return NextResponse.json(
      { error: 'Gagal memproses permintaan. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}

// PUT /api/servers/[id] - Update server
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only ADMIN and STAFF can update servers
    const { session, error: authError } = await requireManager()
    if (authError) {
      return authError
    }

    const { id } = await params
    const body = await request.json()

    // Check if server exists
    const existingServer = await prisma.server.findUnique({
      where: { id }
    })

    if (!existingServer) {
      return NextResponse.json({ error: 'Server tidak ditemukan' }, { status: 404 })
    }

    // Validate server type if provided
    if (body.serverType && !Object.values(ServerType).includes(body.serverType)) {
      return NextResponse.json(
        { error: 'Tipe server tidak valid' },
        { status: 400 }
      )
    }

    // Validate server status if provided
    if (body.status && !Object.values(ServerStatus).includes(body.status)) {
      return NextResponse.json(
        { error: 'Status server tidak valid' },
        { status: 400 }
      )
    }

    // Calculate days to expiry if expiry date is provided
    let daysToExpiry = existingServer.daysToExpiry
    if (body.expiryDate !== undefined) {
      daysToExpiry = daysUntil(body.expiryDate || null)
    }

    // Update server
    const updatedServer = await prisma.server.update({
      where: { id },
      data: {
        ...(body.serverName !== undefined && { serverName: body.serverName.trim() }),
        ...(body.provider !== undefined && { provider: body.provider.trim() }),
        ...(body.serverType !== undefined && { serverType: body.serverType }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.ipAddress !== undefined && { ipAddress: body.ipAddress?.trim() || null }),
        ...(body.createdDate !== undefined && { createdDate: body.createdDate ? new Date(body.createdDate) : null }),
        ...(body.expiryDate !== undefined && { expiryDate: body.expiryDate ? new Date(body.expiryDate) : null }),
        ...(daysToExpiry !== existingServer.daysToExpiry && { daysToExpiry }),
        ...(body.username !== undefined && { username: body.username?.trim() || null }),
        ...(body.password !== undefined && { password: await encryptSecret(body.password?.trim()) }),
        ...(body.notes !== undefined && { notes: body.notes?.trim() || null }),
        ...(body.isMonitored !== undefined && { isMonitored: body.isMonitored }),
        ...(body.uptimePercent !== undefined && { uptimePercent: body.uptimePercent ? parseFloat(body.uptimePercent) : null }),
        ...(body.lastDowntime !== undefined && { lastDowntime: body.lastDowntime ? new Date(body.lastDowntime) : null }),
        lastChecked: new Date()
      }
    })

    // Handle domain assignments if provided
    if (body.domainIds !== undefined && Array.isArray(body.domainIds)) {
      // First, unassign all domains currently assigned to this server
      await prisma.domain.updateMany({
        where: {
          serverId: id
        },
        data: {
          serverId: null
        }
      })
      
      // Then assign the selected domains to this server
      if (body.domainIds.length > 0) {
        await prisma.domain.updateMany({
          where: {
            id: { in: body.domainIds }
          },
          data: {
            serverId: id
          }
        })
      }
    }

    await ActivityLogger.serverUpdated(session.user.id, updatedServer.serverName, updatedServer.id)

    return NextResponse.json({
      success: true,
      message: 'Server diperbarui',
      server: {
        ...(await presentCredentials(updatedServer, session.user.role)),
        uptimePercent: updatedServer.uptimePercent ? Number(updatedServer.uptimePercent) : null
      }
    })

  } catch (error) {
    console.error('❌ Error updating server:', error)
    return NextResponse.json(
      { error: 'Gagal memperbarui server. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}

// DELETE /api/servers/[id] - Delete server
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only ADMIN can delete servers
    const { session, error: authError } = await requireAdmin()
    if (authError) {
      return authError
    }

    const { id } = await params

    // Check if server exists
    const existingServer = await prisma.server.findUnique({
      where: { id }
    })

    if (!existingServer) {
      return NextResponse.json({ error: 'Server tidak ditemukan' }, { status: 404 })
    }

    // Delete server
    await prisma.server.delete({
      where: { id }
    })
    await ActivityLogger.serverDeleted(session.user.id, existingServer.serverName)

    return NextResponse.json({
      success: true,
      message: 'Server dihapus'
    })

  } catch (error) {
    console.error('❌ Error deleting server:', error)
    return NextResponse.json(
      { error: 'Gagal menghapus server. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}
