import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { encryptLegacyPasswords, presentCredentials } from '@/lib/credentials'
import { encryptSecret } from '@/lib/secret-box'
import { ActivityLogger } from '@/lib/activity-logger'
import { WebsiteStatus } from '@prisma/client'
import { PRIVATE_CACHE_CONTROL, requireManager } from '@/lib/permissions'
import { normalizeSubdomain, websiteAddress } from '@/lib/subdomain'
import { websiteInclude, resolveServerId } from '@/lib/website-server'

// GET /api/websites - List all websites with stats
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Kamu perlu masuk dulu' }, { status: 401 })
    }

    // Fetch all websites with domain information
    const websites = await prisma.website.findMany({
      orderBy: [
        { status: 'asc' },
        { siteName: 'asc' }
      ],
      include: websiteInclude
    })
    await encryptLegacyPasswords('website', websites)

    // Calculate statistics
    const stats = {
      total: websites.length,
      active: websites.filter(w => w.status === 'ACTIVE').length,
      inactive: websites.filter(w => w.status === 'INACTIVE').length,
      maintenance: websites.filter(w => w.status === 'MAINTENANCE').length,
      development: websites.filter(w => w.status === 'DEVELOPMENT').length,
      suspended: websites.filter(w => w.status === 'SUSPENDED').length,
      live: websites.filter(w => w.isLive).length,
      offline: websites.filter(w => !w.isLive).length
    }

    return NextResponse.json({
      success: true,
      websites: await Promise.all(websites.map(website => presentCredentials(website, session.user.role))),
      stats
    }, { headers: { 'Cache-Control': PRIVATE_CACHE_CONTROL } })

  } catch (error) {
    console.error('❌ Error fetching websites:', error)
    return NextResponse.json(
      { error: 'Gagal memproses permintaan. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}

// POST /api/websites - Create new website
export async function POST(request: NextRequest) {
  try {
    // Only ADMIN and STAFF can create websites
    const { session, error: authError } = await requireManager()
    if (authError) {
      return authError
    }

    const body = await request.json()
    
    // Validate required fields
    if (!body.siteName || !body.domainId) {
      return NextResponse.json(
        { error: 'Nama website dan domain wajib diisi' },
        { status: 400 }
      )
    }

    // Validate website status
    if (body.status && !Object.values(WebsiteStatus).includes(body.status)) {
      return NextResponse.json(
        { error: 'Status website tidak valid' },
        { status: 400 }
      )
    }

    // Check if domain exists
    const domain = await prisma.domain.findUnique({
      where: { id: body.domainId }
    })

    if (!domain) {
      return NextResponse.json(
        { error: 'Domain tidak ditemukan' },
        { status: 404 }
      )
    }

    const subdomain = normalizeSubdomain(body.subdomain, domain.domain)
    if (!subdomain.ok) {
      return NextResponse.json({ error: subdomain.error }, { status: 400 })
    }

    // One website per address (domain + subdomain)
    const taken = await prisma.website.findFirst({
      where: { domainId: domain.id, subdomain: subdomain.value },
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

    // Create website
    const website = await prisma.website.create({
      data: {
        siteName: body.siteName.trim(),
        domainId: body.domainId,
        subdomain: subdomain.value,
        username: body.username?.trim() || null,
        password: await encryptSecret(body.password?.trim()),
        cms: body.cms?.trim() || null,
        description: body.description?.trim() || null,
        notes: body.notes?.trim() || null,
        status: body.status || 'ACTIVE',
        isLive: body.isLive !== undefined ? body.isLive : true,
        serverId: serverId.value ?? null
      },
      include: websiteInclude
    })

    await ActivityLogger.websiteAdded(session.user.id, website.siteName, website.id)

    return NextResponse.json({
      success: true,
      message: 'Website ditambahkan',
      website: await presentCredentials(website, session.user.role)
    })

  } catch (error) {
    console.error('❌ Error creating website:', error)
    return NextResponse.json(
      { error: 'Gagal menambahkan website. Coba lagi, ya.' },
      { status: 500 }
    )
  }
}

