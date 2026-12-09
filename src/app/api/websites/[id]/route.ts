import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { presentCredentials } from '@/lib/credentials'
import { encryptSecret } from '@/lib/secret-box'
import { ActivityLogger } from '@/lib/activity-logger'
import { WebsiteStatus } from '@prisma/client'
import { PRIVATE_CACHE_CONTROL, requireManager, requireAdmin } from '@/lib/permissions'
import { normalizeSubdomain, websiteAddress } from '@/lib/subdomain'
import { websiteInclude, resolveServerId } from '@/lib/website-server'

// GET /api/websites/[id] - Get website by ID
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

    const website = await prisma.website.findUnique({
      where: { id },
      include: websiteInclude
    })

    if (!website) {
      return NextResponse.json({ error: 'Website tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      website: await presentCredentials(website, session.user.role)
    }, { headers: { 'Cache-Control': PRIVATE_CACHE_CONTROL } })

  } catch (error) {
    console.error('❌ Error fetching website:', error)
    return NextResponse.json(
      { error: 'Gagal memproses permintaan. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}

// PUT /api/websites/[id] - Update website
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only ADMIN and STAFF can update websites
    const { session, error: authError } = await requireManager()
    if (authError) {
      return authError
    }

    const { id } = await params
    const body = await request.json()

    // Check if website exists
    const existingWebsite = await prisma.website.findUnique({
      where: { id }
    })

    if (!existingWebsite) {
      return NextResponse.json({ error: 'Website tidak ditemukan' }, { status: 404 })
    }

    // Validate website status if provided
    if (body.status && !Object.values(WebsiteStatus).includes(body.status)) {
      return NextResponse.json(
        { error: 'Status website tidak valid' },
        { status: 400 }
      )
    }

    // Resolve the target domain (new one if it changes) so the subdomain can be checked against it
    const domainId: string = body.domainId || existingWebsite.domainId
    const domain = await prisma.domain.findUnique({
      where: { id: domainId },
      select: { id: true, domain: true }
    })

    if (!domain) {
      return NextResponse.json(
        { error: 'Domain tidak ditemukan' },
        { status: 404 }
      )
    }

    // Omitted subdomain keeps the current one; "" moves the site to the domain itself
    const subdomain = body.subdomain === undefined
      ? { ok: true as const, value: existingWebsite.subdomain }
      : normalizeSubdomain(body.subdomain, domain.domain)
    if (!subdomain.ok) {
      return NextResponse.json({ error: subdomain.error }, { status: 400 })
    }

    // One website per address (domain + subdomain)
    const taken = await prisma.website.findFirst({
      where: { domainId, subdomain: subdomain.value, NOT: { id } },
      select: { siteName: true }
    })
    if (taken) {
      return NextResponse.json(
        { error: `${websiteAddress(subdomain.value, domain.domain)} sudah dipakai website "${taken.siteName}"` },
        { status: 409 }
      )
    }

    const serverId = await resolveServerId(body.serverId)
    if (!serverId.ok) {
      return NextResponse.json({ error: serverId.error }, { status: serverId.status })
    }

    // Update website
    const updatedWebsite = await prisma.website.update({
      where: { id },
      data: {
        siteName: body.siteName?.trim() || existingWebsite.siteName,
        domainId,
        subdomain: subdomain.value,
        username: body.username?.trim() || existingWebsite.username,
        password: body.password?.trim() ? await encryptSecret(body.password.trim()) : existingWebsite.password,
        cms: body.cms?.trim() || existingWebsite.cms,
        description: body.description?.trim() || existingWebsite.description,
        notes: body.notes?.trim() || existingWebsite.notes,
        status: body.status || existingWebsite.status,
        isLive: body.isLive !== undefined ? body.isLive : existingWebsite.isLive,
        // Omitted keeps the current server; "" or null makes it follow the domain again
        ...(serverId.value !== undefined && { serverId: serverId.value })
      },
      include: websiteInclude
    })

    await ActivityLogger.websiteUpdated(session.user.id, updatedWebsite.siteName, updatedWebsite.id)

    return NextResponse.json({
      success: true,
      message: 'Website diperbarui',
      website: await presentCredentials(updatedWebsite, session.user.role)
    })

  } catch (error) {
    console.error('❌ Error updating website:', error)
    return NextResponse.json(
      { error: 'Gagal memperbarui website. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}

// DELETE /api/websites/[id] - Delete website
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only ADMIN can delete websites
    const { session, error: authError } = await requireAdmin()
    if (authError) {
      return authError
    }

    const { id } = await params

    // Check if website exists
    const website = await prisma.website.findUnique({
      where: { id }
    })

    if (!website) {
      return NextResponse.json({ error: 'Website tidak ditemukan' }, { status: 404 })
    }

    // Delete website
    await prisma.website.delete({
      where: { id }
    })

    await ActivityLogger.websiteDeleted(session.user.id, website.siteName)

    return NextResponse.json({
      success: true,
      message: 'Website dihapus'
    })

  } catch (error) {
    console.error('❌ Error deleting website:', error)
    return NextResponse.json(
      { error: 'Gagal menghapus website. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}

