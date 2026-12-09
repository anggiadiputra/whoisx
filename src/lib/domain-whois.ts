import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import type { LookupResult, ProcessedWhoisData, RDAPResponse } from '@/lib/rdap'

/**
 * The domain columns a WHOIS lookup fills. Every route that stores a lookup uses this,
 * so adding a domain, refreshing it and the batch import all keep the same fields.
 */
export function whoisDomainFields(data: ProcessedWhoisData) {
  return {
    registrar: data.registrar ?? null,
    createdDate: data.createdDate ?? null,
    expiryDate: data.expiryDate ?? null,
    updatedDate: data.updatedDate ?? null,
    daysToExpiry: data.daysToExpiry ?? null,
    nameServers: data.nameservers ? JSON.stringify(data.nameservers) : null,
    domainStatus: data.domainStatus ?? null,
    dnssecStatus: data.dnssecStatus ?? null,
    registrarWhoisServer: data.registrarWhoisServer ?? null,
    lastChecked: new Date(),
  } satisfies Prisma.DomainUpdateInput
}

/** Keep only the latest raw RDAP response for a domain (two plain queries: D1 has no transactions) */
export async function replaceWhoisCache(domain: string, rawData: RDAPResponse) {
  await prisma.whoisCache.deleteMany({ where: { domain } })
  await prisma.whoisCache.create({ data: { domain, whoisData: rawData as unknown as Prisma.InputJsonValue } })
}

/** Store a successful lookup on an existing domain record */
export async function saveWhoisResult(domainId: string, domain: string, result: LookupResult) {
  if (!result.success || !result.data) return null
  const updated = await prisma.domain.update({
    where: { id: domainId },
    data: whoisDomainFields(result.data),
  })
  if (result.rawData) await replaceWhoisCache(domain, result.rawData)
  return updated
}
