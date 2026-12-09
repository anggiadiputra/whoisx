import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { lookupDomain } from '@/lib/rdap'
import { requireManager } from '@/lib/permissions'
import { saveWhoisResult } from '@/lib/domain-whois'
import { notifyWhoisUpdated } from '@/lib/whatsapp'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only ADMIN and STAFF can refresh stored WHOIS data
    const { error } = await requireManager()
    if (error) {
      return error
    }

    const { id } = await params

    // Get domain from database
    const domain = await prisma.domain.findUnique({
      where: { id }
    })

    if (!domain) {
      return NextResponse.json({
        success: false,
        error: 'Domain tidak ditemukan'
      }, { status: 404 })
    }

    const whoisResult = await lookupDomain(domain.domain)

    if (!whoisResult.success) {
      return NextResponse.json({
        success: false,
        error: whoisResult.error || 'Gagal mengambil data WHOIS. Coba lagi, ya.'
      }, { status: 502 })
    }

    const updatedDomain = await saveWhoisResult(domain.id, domain.domain, whoisResult)
    // Only a changed expiry date is worth a message (usually: the domain was renewed)
    if (updatedDomain && updatedDomain.expiryDate?.getTime() !== domain.expiryDate?.getTime()) {
      await notifyWhoisUpdated(domain.domain, domain.expiryDate, updatedDomain.expiryDate)
    }

    return NextResponse.json({
      success: true,
      data: updatedDomain,
      message: 'Data WHOIS diperbarui',
      provider: whoisResult.provider
    })

  } catch (error) {
    console.error('Error updating WHOIS:', error)
    return NextResponse.json({
      success: false,
      error: 'Gagal memperbarui data WHOIS. Coba lagi, ya.'
    }, { status: 500 })
  }
}
