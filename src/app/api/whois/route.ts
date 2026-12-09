import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { lookupDomain, isCacheValid } from '@/lib/rdap'
import { requireManager } from '@/lib/permissions'
import { replaceWhoisCache } from '@/lib/domain-whois'

// POST /api/whois - Single domain WHOIS lookup
export async function POST(request: NextRequest) {
  try {
    // Lookups write to the WHOIS cache, so only ADMIN and STAFF may trigger them
    const { error } = await requireManager()
    if (error) {
      return error
    }

    const body = await request.json()
    const { domain, forceRefresh = false } = body
    
    if (!domain) {
      return NextResponse.json({
        success: false,
        error: 'Domain wajib diisi'
      }, { status: 400 })
    }
    
    const domainLower = domain.toLowerCase()
    
    // Check cache first (unless force refresh is requested)
    if (!forceRefresh) {
      const cached = await prisma.whoisCache.findFirst({
        where: { domain: domainLower },
        orderBy: { cachedAt: 'desc' }
      })
      
      if (cached && isCacheValid(cached.cachedAt)) {
        return NextResponse.json({
          success: true,
          data: cached.whoisData,
          source: 'cache',
          cachedAt: cached.cachedAt
        })
      }
    }
    
    // Perform fresh WHOIS lookup
    const whoisResult = await lookupDomain(domain)
    
    if (!whoisResult.success) {
      return NextResponse.json({
        success: false,
        error: whoisResult.error,
        provider: whoisResult.provider
      }, { status: 400 })
    }
    
    // The cache belongs to tracked domains (foreign key), so only those are cached
    const tracked = await prisma.domain.findUnique({ where: { domain: domainLower }, select: { id: true } })
    if (tracked && whoisResult.rawData) {
      await replaceWhoisCache(domainLower, whoisResult.rawData)
    }
    
    return NextResponse.json({
      success: true,
      data: whoisResult.rawData,
      processedData: whoisResult.data,
      source: 'fresh',
      provider: whoisResult.provider
    })
  } catch (error) {
    console.error('Error in WHOIS lookup:', error)
    return NextResponse.json({
      success: false,
      error: 'Gagal mengecek WHOIS. Coba lagi, ya.'
    }, { status: 500 })
  }
}
