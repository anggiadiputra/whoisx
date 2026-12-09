import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { batchLookupDomains } from '@/lib/rdap'
import { requireManager } from '@/lib/permissions'
import { replaceWhoisCache, whoisDomainFields } from '@/lib/domain-whois'

// POST /api/whois/batch - Batch WHOIS lookup for multiple domains
export async function POST(request: NextRequest) {
  try {
    // Batch lookups create and update domain records, so only ADMIN and STAFF may run them
    const { error } = await requireManager()
    if (error) {
      return error
    }

    const body = await request.json()
    const { domains, updateExisting = false } = body
    
    if (!domains || !Array.isArray(domains) || domains.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Daftar domain wajib diisi'
      }, { status: 400 })
    }
    
    if (domains.length > 100) {
      return NextResponse.json({
        success: false,
        error: 'Maksimal 100 domain sekali proses'
      }, { status: 400 })
    }
    
    const results = []
    const batchResults = await batchLookupDomains(domains)
    
    // Process results and update/create domain records
    for (const result of batchResults) {
      try {
        if (result.success && result.data) {
          const domainLower = result.domain.toLowerCase()
          
          // Check if domain exists
          const existingDomain = await prisma.domain.findUnique({
            where: { domain: domainLower }
          })
          
          const domainData = {
            domain: domainLower,
            ...whoisDomainFields(result.data),
          }
          
          if (existingDomain) {
            if (updateExisting) {
              // Update existing domain
              await prisma.domain.update({
                where: { domain: domainLower },
                data: domainData
              })
              
              results.push({
                domain: result.domain,
                action: 'updated',
                success: true,
                data: result.data
              })
            } else {
              results.push({
                domain: result.domain,
                action: 'skipped',
                success: true,
                message: 'Domain sudah ada. Pakai updateExisting=true untuk memperbaruinya.'
              })
            }
          } else {
            // Create new domain
            await prisma.domain.create({
              data: domainData
            })
            
            results.push({
              domain: result.domain,
              action: 'created',
              success: true,
              data: result.data
            })
          }
          
          // Cache WHOIS data (skipped domains are not touched)
          if (result.rawData && (!existingDomain || updateExisting)) {
            await replaceWhoisCache(domainLower, result.rawData)
          }
        } else {
          // WHOIS lookup failed
          results.push({
            domain: result.domain,
            action: 'failed',
            success: false,
            error: result.error
          })
        }
      } catch (dbError) {
        console.error(`Database error for domain ${result.domain}:`, dbError)
        results.push({
          domain: result.domain,
          action: 'failed',
          success: false,
          error: 'Gagal menyimpan ke database: ' + (dbError instanceof Error ? dbError.message : String(dbError))
        })
      }
    }
    
    const successCount = results.filter(r => r.success).length
    const failureCount = results.filter(r => !r.success).length
    
    return NextResponse.json({
      success: true,
      summary: {
        total: domains.length,
        successful: successCount,
        failed: failureCount,
        created: results.filter(r => r.action === 'created').length,
        updated: results.filter(r => r.action === 'updated').length,
        skipped: results.filter(r => r.action === 'skipped').length
      },
      results
    })
  } catch (error) {
    console.error('Error in batch WHOIS lookup:', error)
    return NextResponse.json({
      success: false,
      error: 'Gagal mengecek WHOIS massal. Coba lagi, ya.'
    }, { status: 500 })
  }
}
