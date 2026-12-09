import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { UserRole } from '@prisma/client'
import authOptions from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getAppName } from '@/lib/app-settings'
import { isValidCronRequest } from '@/lib/cron-auth'
import { daysUntil } from '@/lib/expiry'
import { lookupDomain } from '@/lib/rdap'
import { saveWhoisResult } from '@/lib/domain-whois'
import { buildExpiryDigest, selectDueItems, EXPIRED_REMINDER_DAYS, type ExpiringItem } from '@/lib/expiry-reminders'
import { getWhatsAppSettings, getWhatsAppToken, sendWhatsApp } from '@/lib/whatsapp'

// Lookups per run: keeps the daily run well inside the Worker's subrequest limit
const MAX_WHOIS_REFRESH = 10
// A domain checked within this window is not looked up again
const REFRESH_AFTER_MS = 20 * 60 * 60 * 1000

/**
 * Daily expiry reminder, called by the Cron Trigger in worker.ts (Bearer token from cron-auth).
 * Admins can call it too: GET (or ?dryRun=1) previews today's message without sending.
 */
async function handle(request: NextRequest, method: 'GET' | 'POST') {
  const fromCron = await isValidCronRequest(request.headers.get('authorization'), process.env.NEXTAUTH_SECRET)
  if (!fromCron) {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ success: false, error: 'Kamu perlu masuk dulu' }, { status: 401 })
    if (session.user.role !== UserRole.ADMIN) {
      return NextResponse.json({ success: false, error: 'Kamu nggak punya akses untuk ini' }, { status: 403 })
    }
  }
  const dryRun = method === 'GET' || request.nextUrl.searchParams.get('dryRun') === '1'

  const [settings, token] = await Promise.all([getWhatsAppSettings(), getWhatsAppToken()])

  // Before reminding, re-check WHOIS for domains near expiry: a renewed domain then drops off the list
  let refreshed = 0
  if (!dryRun) {
    const now = Date.now()
    const candidates = await prisma.domain.findMany({
      where: { expiryDate: { not: null } },
      select: { id: true, domain: true, expiryDate: true, lastChecked: true },
    })
    const stale = candidates
      .filter(d => {
        const days = daysUntil(d.expiryDate)
        return days !== null && days >= -EXPIRED_REMINDER_DAYS && days <= settings.thresholds.warning &&
          (!d.lastChecked || now - d.lastChecked.getTime() > REFRESH_AFTER_MS)
      })
      .slice(0, MAX_WHOIS_REFRESH)
    for (const domain of stale) {
      const result = await lookupDomain(domain.domain)
      if (result.success && (await saveWhoisResult(domain.id, domain.domain, result))) refreshed++
    }
  }

  const [domains, servers] = await Promise.all([
    prisma.domain.findMany({ where: { expiryDate: { not: null } }, select: { domain: true, expiryDate: true } }),
    prisma.server.findMany({
      where: { expiryDate: { not: null }, status: { not: 'CANCELLED' } },
      select: { serverName: true, expiryDate: true },
    }),
  ])
  const items: ExpiringItem[] = [
    ...domains.map(d => ({ kind: 'domain' as const, name: d.domain, expiryDate: d.expiryDate })),
    ...servers.map(s => ({ kind: 'server' as const, name: s.serverName, expiryDate: s.expiryDate })),
  ]
  const due = selectDueItems(items, settings.thresholds)
  const message = due.length ? buildExpiryDigest(due, settings.thresholds, await getAppName()) : null

  const summary = { due: due.length, refreshed, message }
  if (dryRun) return NextResponse.json({ success: true, sent: false, reason: 'preview', ...summary })
  if (!settings.enabled || !settings.notifyExpiry || !settings.target || !token) {
    return NextResponse.json({ success: true, sent: false, reason: 'disabled', ...summary })
  }
  if (!message) return NextResponse.json({ success: true, sent: false, reason: 'nothing-due', ...summary })

  try {
    await sendWhatsApp(token, settings.target, message)
    return NextResponse.json({ success: true, sent: true, ...summary })
  } catch (error) {
    console.error('Expiry reminder failed:', error)
    return NextResponse.json({ success: false, sent: false, error: error instanceof Error ? error.message : String(error), ...summary }, { status: 502 })
  }
}

export function GET(request: NextRequest) {
  return handle(request, 'GET')
}

export function POST(request: NextRequest) {
  return handle(request, 'POST')
}
