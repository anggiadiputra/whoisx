import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { lookupDomain, validateDomain } from '@/lib/rdap'
import { DomainStatus, Prisma } from '@prisma/client'
import { daysUntil, wibDayStart } from '@/lib/expiry'
import { parseNotes, parseRenewalPrice } from '@/lib/domain-input'
import { replaceWhoisCache, whoisDomainFields } from '@/lib/domain-whois'
import { ActivityLogger } from '@/lib/activity-logger'
import { requireManager, requireSession, PRIVATE_CACHE_CONTROL } from '@/lib/permissions'

// Columns the list may be sorted by (anything else would make Prisma throw)
const SORTABLE_FIELDS = ['expiryDate', 'domain', 'registrar', 'renewalPrice', 'createdAt', 'lastChecked', 'status'] as const
type SortableField = typeof SORTABLE_FIELDS[number]
const MAX_PAGE_SIZE = 100

function intParam(value: string | null): number | null {
  if (value === null || value === '') return null
  const n = parseInt(value)
  return Number.isNaN(n) ? null : n
}

/**
 * GET /api/domains - List domains.
 *
 * Filters: `search` (domain, registrar, notes), `expiring=N` (expires today up to N days from now),
 * `expiringAfter=N` (more than N days away), `status`, `registrar`, `availableForWebsite=true`.
 * Days are WIB calendar days, the same as `daysToExpiry`.
 *
 * Without `page` every match is returned. With `page` (and `pageSize`, default 10, max 100) only that
 * page comes back, plus `total` and `matching` (id, domain and server id of every match, for
 * "select all" in bulk actions). `stats` always covers all domains, not just the filtered ones.
 */
export async function GET(request: NextRequest) {
  const headers = new Headers()
  headers.set('Cache-Control', PRIVATE_CACHE_CONTROL)
  
  try {
    const { error: authError } = await requireSession()
    if (authError) {
      return authError
    }

    const { searchParams } = new URL(request.url)
    const expiring = intParam(searchParams.get('expiring'))
    const expiringAfter = intParam(searchParams.get('expiringAfter'))
    const registrar = searchParams.get('registrar')
    const status = searchParams.get('status')
    const search = searchParams.get('search')?.trim()
    const availableForWebsite = searchParams.get('availableForWebsite')
    const requestedSort = searchParams.get('sortBy') || 'expiryDate'
    const sortBy = requestedSort === 'daysToExpiry' ? 'expiryDate' : requestedSort
    const sortOrder = searchParams.get('sortOrder') === 'desc' ? 'desc' : 'asc'
    const page = intParam(searchParams.get('page'))
    const pageSize = Math.min(Math.max(intParam(searchParams.get('pageSize')) ?? 10, 1), MAX_PAGE_SIZE)

    if (!SORTABLE_FIELDS.includes(sortBy as SortableField)) {
      return NextResponse.json({ success: false, error: 'Kolom urutan tidak dikenal' }, { status: 400 })
    }
    
    const now = new Date()
    const where: Prisma.DomainWhereInput = {}
    
    if (expiring !== null) {
      where.expiryDate = { gte: wibDayStart(0, now), lt: wibDayStart(expiring + 1, now) }
    } else if (expiringAfter !== null) {
      where.expiryDate = { gte: wibDayStart(expiringAfter + 1, now) }
    }
    
    // SQLite/D1 LIKE is already case-insensitive for ASCII; Prisma rejects `mode` on SQLite
    if (registrar) {
      where.registrar = { contains: registrar }
    }
    
    if (status && status in DomainStatus) {
      where.status = status as DomainStatus
    }
    
    if (search) {
      where.OR = [
        { domain: { contains: search } },
        { registrar: { contains: search } },
        { notes: { contains: search } }
      ]
    }

    // Domains with no website yet
    if (availableForWebsite === 'true') {
      where.websites = { none: {} }
    }
    
    const paginated = page !== null
    const currentPage = Math.max(page ?? 1, 1)

    // The raw WHOIS JSON is left out: it is large, and the detail dialog loads it on its own
    const [domains, matching, allExpiryDates] = await Promise.all([
      prisma.domain.findMany({
        where,
        // Domain name breaks ties so pages never overlap or skip rows
        orderBy: [{ [sortBy]: sortOrder }, { domain: 'asc' }],
        ...(paginated && { skip: (currentPage - 1) * pageSize, take: pageSize }),
        include: {
          server: {
            select: {
              id: true,
              serverName: true,
              provider: true,
              serverType: true,
              status: true
            }
          }
        }
      }),
      paginated
        ? prisma.domain.findMany({
            where,
            orderBy: [{ [sortBy]: sortOrder }, { domain: 'asc' }],
            select: { id: true, domain: true, server: { select: { id: true } } }
          })
        : null,
      prisma.domain.findMany({ select: { expiryDate: true } }),
    ])
    
    const domainsWithCalculatedExpiry = domains.map(domain => ({
      ...domain,
      daysToExpiry: daysUntil(domain.expiryDate, now),
      // Same value as `registrar` (both come from the RDAP registrar vCard); kept for the UI
      realRegistrarName: domain.registrar,
    }))
    
    const days = allExpiryDates.map(d => daysUntil(d.expiryDate, now)).filter((d): d is number => d !== null)
    const stats = {
      total: allExpiryDates.length,
      noExpiry: allExpiryDates.length - days.length,
      expired: days.filter(d => d < 0).length,
      expiring30: days.filter(d => d >= 0 && d <= 30).length,
      expiring7: days.filter(d => d >= 0 && d <= 7).length,
      expiring1: days.filter(d => d >= 0 && d <= 1).length,
    }

    return NextResponse.json({
      success: true,
      domains: domainsWithCalculatedExpiry,
      stats,
      ...(matching && { total: matching.length, page: currentPage, pageSize, matching }),
    }, { headers })
  } catch (error) {
    console.error('Error fetching domains:', error)
    return NextResponse.json({
      success: false,
      error: 'Gagal memuat domain. Coba lagi, ya.'
    }, { status: 500 })
  }
}

// POST /api/domains - Add new domain with WHOIS lookup
export async function POST(request: NextRequest) {
  try {
    // Only ADMIN and STAFF can add domains
    const { session, error } = await requireManager()
    if (error) {
      return error
    }
    
    const body = await request.json()
    const domain = typeof body.domain === 'string' ? body.domain.trim().toLowerCase() : ''
    
    if (!domain) {
      return NextResponse.json({
        success: false,
        error: 'Domain wajib diisi'
      }, { status: 400 })
    }

    if (!validateDomain(domain)) {
      return NextResponse.json({
        success: false,
        error: 'Format domain tidak valid. Contoh: contoh.com atau toko.co.id'
      }, { status: 400 })
    }

    const price = parseRenewalPrice(body.renewalPrice)
    if (!price.ok) {
      return NextResponse.json({ success: false, error: price.error }, { status: 400 })
    }
    
    const existingDomain = await prisma.domain.findUnique({
      where: { domain }
    })
    
    if (existingDomain) {
      return NextResponse.json({
        success: false,
        error: 'Domain sudah ada'
      }, { status: 409 })
    }
    
    // A failed lookup still adds the domain; WHOIS can be refreshed later
    const whoisResult = await lookupDomain(domain)
    
    const newDomain = await prisma.domain.create({
      data: {
        domain,
        renewalPrice: price.value ?? null,
        notes: parseNotes(body.notes) ?? null,
        status: DomainStatus.ACTIVE,
        ...(whoisResult.success && whoisResult.data
          ? whoisDomainFields(whoisResult.data)
          : { lastChecked: new Date() }),
      }
    })
    
    if (whoisResult.success && whoisResult.rawData) {
      await replaceWhoisCache(domain, whoisResult.rawData)
    }
    
    // Log activity
    await ActivityLogger.domainAdded(session.user.id, domain, newDomain.id)
    
    return NextResponse.json({
      success: true,
      data: newDomain,
      whoisProvider: whoisResult.provider,
      ...(!whoisResult.success && { whoisError: whoisResult.error })
    })
  } catch (error) {
    console.error('Error creating domain:', error)
    return NextResponse.json({
      success: false,
      error: 'Gagal menambahkan domain. Coba lagi, ya.'
    }, { status: 500 })
  }
}
