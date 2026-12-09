import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireSession } from '@/lib/permissions'
import { daysUntil } from '@/lib/expiry'

// name_servers holds a JSON array of host names
function parseNameServers(value: string | null): string[] {
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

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

    // Get domain with WHOIS cache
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

    // Calculate days to expiry
    const daysToExpiry = daysUntil(domain.expiryDate)

    // Format the response with all available WHOIS data
    // whoisData is a Json column; its shape depends on the RDAP provider
    const whoisData = (domain.whoisCache[0]?.whoisData || null) as Record<string, unknown> | null

    const detailedInfo = {
      // Basic domain info
      domain: domain.domain,
      status: domain.status,
      
      // Dates
      createdDate: domain.createdDate,
      expiryDate: domain.expiryDate,
      updatedDate: domain.updatedDate,
      daysToExpiry,
      
      // Registrar info
      registrar: domain.registrar,
      registrarUrl: whoisData?.registrarUrl || null,
      registrarWhoisServer: domain.registrarWhoisServer,
      registrarAbuseContactEmail: whoisData?.registrarAbuseContactEmail || null,
      registrarAbuseContactPhone: whoisData?.registrarAbuseContactPhone || null,
      
      // Domain status
      domainStatus: domain.domainStatus ? domain.domainStatus.split(', ') : (whoisData?.status || []),
      
      // Name servers
      nameServers: parseNameServers(domain.nameServers),
      
      // Contact information (if available)
      registrant: whoisData?.registrant || null,
      admin: whoisData?.admin || null,
      tech: whoisData?.tech || null,
      billing: whoisData?.billing || null,
      
      // Technical details
      dnssec: domain.dnssecStatus,
      
      // Cache info
      lastChecked: domain.lastChecked,
      whoisCachedAt: domain.whoisCache[0]?.cachedAt || null,
      
      // Additional notes
      notes: domain.notes,
      renewalPrice: domain.renewalPrice,
      
      // Raw WHOIS data (for advanced users)
      rawWhoisData: whoisData
    }

    return NextResponse.json({
      success: true,
      data: detailedInfo
    })

  } catch (error) {
    console.error('Error fetching WHOIS details:', error)
    return NextResponse.json({
      success: false,
      error: 'Gagal memuat detail WHOIS. Coba lagi, ya.'
    }, { status: 500 })
  }
}
