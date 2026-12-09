import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { lookupDomain } from '@/lib/rdap'
import { requireManager, requireSession, PRIVATE_CACHE_CONTROL } from '@/lib/permissions'
import { Prisma, UserRole } from '@prisma/client'
import { daysUntil } from '@/lib/expiry'
import { parseNotes, parseRenewalPrice } from '@/lib/domain-input'
import { replaceWhoisCache, whoisDomainFields } from '@/lib/domain-whois'
import { ActivityLogger } from '@/lib/activity-logger'

// GET /api/domains/[id] - Get domain details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError } = await requireSession()
    if (authError) {
      return authError
    }

    const { id } = await params
    const domain = await prisma.domain.findUnique({
      where: { id },
      include: {
        whoisCache: {
          orderBy: {
            cachedAt: 'desc'
          },
          take: 1
        }
      }
    })
    
    if (!domain) {
      return NextResponse.json({
        success: false,
        error: 'Domain tidak ditemukan'
      }, { status: 404 })
    }
    
    return NextResponse.json({
      success: true,
      data: {
        ...domain,
        daysToExpiry: daysUntil(domain.expiryDate)
      }
    }, { headers: { 'Cache-Control': PRIVATE_CACHE_CONTROL } })
  } catch (error) {
    console.error('Error fetching domain:', error)
    return NextResponse.json({
      success: false,
      error: 'Gagal memuat domain. Coba lagi, ya.'
    }, { status: 500 })
  }
}

// PUT /api/domains/[id] - Update renewal price and notes; only the fields sent are changed
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only ADMIN and STAFF can update domains
    const { session, error } = await requireManager()
    if (error) {
      return error
    }

    const { id } = await params
    const body = await request.json()

    const price = parseRenewalPrice(body.renewalPrice)
    if (!price.ok) {
      return NextResponse.json({ success: false, error: price.error }, { status: 400 })
    }
    
    // Check if domain exists
    const existingDomain = await prisma.domain.findUnique({
      where: { id }
    })
    
    if (!existingDomain) {
      return NextResponse.json({
        success: false,
        error: 'Domain tidak ditemukan'
      }, { status: 404 })
    }
    
    let updateData: Prisma.DomainUpdateInput = {
      ...(price.value !== undefined && { renewalPrice: price.value }),
      ...(body.notes !== undefined && { notes: parseNotes(body.notes) }),
    }
    
    // Optionally refresh WHOIS in the same request
    if (body.refreshWhois) {
      const whoisResult = await lookupDomain(existingDomain.domain)
      if (whoisResult.success && whoisResult.data) {
        updateData = { ...updateData, ...whoisDomainFields(whoisResult.data) }
        if (whoisResult.rawData) {
          await replaceWhoisCache(existingDomain.domain, whoisResult.rawData)
        }
      }
    }
    
    const updatedDomain = await prisma.domain.update({
      where: { id },
      data: updateData,
      include: {
        whoisCache: {
          orderBy: {
            cachedAt: 'desc'
          },
          take: 1
        }
      }
    })
    
    await ActivityLogger.domainUpdated(session.user.id, updatedDomain.domain, updatedDomain.id)

    return NextResponse.json({
      success: true,
      data: {
        ...updatedDomain,
        daysToExpiry: daysUntil(updatedDomain.expiryDate)
      }
    })
  } catch (error) {
    console.error('Error updating domain:', error)
    return NextResponse.json({
      success: false,
      error: 'Gagal memperbarui domain. Coba lagi, ya.'
    }, { status: 500 })
  }
}

// DELETE /api/domains/[id] - Delete domain
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only ADMIN and STAFF can delete domains
    const { session, error } = await requireManager()
    if (error) {
      return error
    }

    const { id } = await params
    // Check if domain exists
    const existingDomain = await prisma.domain.findUnique({
      where: { id },
      include: { _count: { select: { websites: true } } }
    })

    if (!existingDomain) {
      return NextResponse.json({
        success: false,
        error: 'Domain tidak ditemukan'
      }, { status: 404 })
    }

    // Deleting a domain also deletes its websites (cascade), and only ADMIN may delete websites
    if (existingDomain._count.websites > 0 && session.user.role !== UserRole.ADMIN) {
      return NextResponse.json({
        success: false,
        error: `Domain ini masih dipakai ${existingDomain._count.websites} website. Hapus website-nya dulu atau minta admin.`
      }, { status: 403 })
    }

    // Delete domain (cascade will handle whois_cache)
    await prisma.domain.delete({
      where: { id }
    })
    await ActivityLogger.domainDeleted(session.user.id, existingDomain.domain)
    
    return NextResponse.json({
      success: true,
      message: 'Domain dihapus'
    })
  } catch (error) {
    console.error('Error deleting domain:', error)
    return NextResponse.json({
      success: false,
      error: 'Gagal menghapus domain. Coba lagi, ya.'
    }, { status: 500 })
  }
}
