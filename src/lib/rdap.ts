// RDAP (the JSON successor of WHOIS) lookups. Which server answers for a TLD comes from
// IANA's bootstrap registry, so registry moves (e.g. .id to PANDI, .org to PIR's new host)
// need no code change. rdap.org, a public redirector, covers TLDs missing from it.

import { daysUntil } from '@/lib/expiry'

export interface RDAPResponse {
  objectClassName: string
  ldhName?: string
  nameservers?: Array<{
    objectClassName: string
    ldhName: string
  }>
  status?: string[]
  events?: Array<{
    eventAction: string
    eventDate: string
  }>
  entities?: Array<{
    objectClassName: string
    handle?: string
    roles?: string[]
    publicIds?: Array<{
      type: string
      identifier: string
    }>
    // vCard (jCard) array: ["vcard", [[name, params, type, value], ...]]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vcardArray?: any[]
    links?: Array<{
      value: string
      rel: string
      href: string
      type: string
    }>
  }>
  secureDNS?: {
    delegationSigned: boolean
  }
  notices?: Array<{
    title: string
    description: string[]
  }>
}

export interface ProcessedWhoisData {
  domain: string
  registrar?: string
  createdDate?: Date
  expiryDate?: Date
  updatedDate?: Date
  nameservers?: string[]
  daysToExpiry?: number
  domainStatus?: string
  dnssecStatus?: string
  registrarWhoisServer?: string
}

export interface LookupResult {
  success: boolean
  data?: ProcessedWhoisData
  rawData?: RDAPResponse
  error?: string
  provider?: string
}

const BOOTSTRAP_URL = 'https://data.iana.org/rdap/dns.json'
const FALLBACK_BASE_URL = 'https://rdap.org/'
const BOOTSTRAP_TTL_MS = 24 * 60 * 60 * 1000
const REQUEST_TIMEOUT_MS = 8000
const MAX_ATTEMPTS = 2

// Kept per Worker isolate; a failed fetch is retried on the next lookup
let bootstrap: { services: Map<string, string[]>; fetchedAt: number } | null = null

async function loadBootstrap(): Promise<Map<string, string[]> | null> {
  if (bootstrap && Date.now() - bootstrap.fetchedAt < BOOTSTRAP_TTL_MS) {
    return bootstrap.services
  }
  try {
    const response = await fetch(BOOTSTRAP_URL, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const json = (await response.json()) as { services: [string[], string[]][] }
    bootstrap = { services: parseBootstrap(json), fetchedAt: Date.now() }
    return bootstrap.services
  } catch (error) {
    console.error('RDAP bootstrap unavailable, using rdap.org:', error)
    return bootstrap?.services ?? null
  }
}

/** IANA's dns.json → TLD (or suffix) → base URLs */
export function parseBootstrap(json: { services: [string[], string[]][] }): Map<string, string[]> {
  const services = new Map<string, string[]>()
  for (const [suffixes, urls] of json.services) {
    for (const suffix of suffixes) {
      services.set(suffix.toLowerCase(), urls.map(url => (url.endsWith('/') ? url : `${url}/`)))
    }
  }
  return services
}

/** Base URLs to ask for a domain: the longest matching suffix from the bootstrap, then rdap.org */
export function rdapBaseUrls(domain: string, services: Map<string, string[]> | null): string[] {
  const labels = domain.toLowerCase().split('.')
  const urls: string[] = []
  if (services) {
    // "shop.co.id" tries "co.id", then "id"
    for (let i = 1; i < labels.length; i++) {
      const match = services.get(labels.slice(i).join('.'))
      if (match) {
        // Prefer https when a registry lists both
        urls.push(...[...match].sort((a, b) => Number(b.startsWith('https')) - Number(a.startsWith('https'))).slice(0, 1))
        break
      }
    }
  }
  urls.push(FALLBACK_BASE_URL)
  return urls
}

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/
const TLD = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/

/** Host-name check for a registrable domain: letters, digits and hyphens per label, alphabetic or IDN (xn--) TLD */
export function validateDomain(domain: string): boolean {
  const value = domain.trim().toLowerCase()
  if (!value || value.length > 253) return false
  const labels = value.split('.')
  if (labels.length < 2) return false
  const tld = labels[labels.length - 1]
  return TLD.test(tld) && labels.slice(0, -1).every(label => LABEL.test(label))
}

class NotFoundError extends Error {}

/** GET with a timeout. 404 is final; network errors, 429 and 5xx are retried once. */
async function fetchRdap(url: string): Promise<RDAPResponse> {
  let lastError: unknown
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/rdap+json, application/json' },
        redirect: 'follow',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
      if (response.status === 404) throw new NotFoundError('Domain not found')
      if (response.ok) return (await response.json()) as RDAPResponse
      lastError = new Error(`HTTP ${response.status}`)
      if (response.status !== 429 && response.status < 500) break
    } catch (error) {
      if (error instanceof NotFoundError) throw error
      lastError = error
    }
    if (attempt < MAX_ATTEMPTS) await new Promise(resolve => setTimeout(resolve, 500))
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

/** RDAP JSON → the fields the app stores */
export function processRDAPResponse(rdapData: RDAPResponse, domain: string, now: Date = new Date()): ProcessedWhoisData {
  const processed: ProcessedWhoisData = { domain: domain.toLowerCase() }

  const registrarEntity = rdapData.entities?.find(entity => entity.roles?.includes('registrar'))
  if (registrarEntity) {
    const fn = registrarEntity.vcardArray?.[1]?.find((prop: unknown[]) => prop[0] === 'fn')
    if (fn?.[3]) processed.registrar = String(fn[3])

    const whoisLink = registrarEntity.links?.find(link => link.rel === 'related' && link.type === 'application/whois')
    if (whoisLink) processed.registrarWhoisServer = whoisLink.href

    if (!processed.registrar) {
      const ianaId = registrarEntity.publicIds?.find(id => id.type === 'IANA Registrar ID')
      if (ianaId) processed.registrar = `Registrar ID: ${ianaId.identifier}`
    }
  }

  for (const event of rdapData.events ?? []) {
    const eventDate = new Date(event.eventDate)
    if (Number.isNaN(eventDate.getTime())) continue
    switch (event.eventAction) {
      case 'registration':
        processed.createdDate = eventDate
        break
      case 'expiration':
        processed.expiryDate = eventDate
        processed.daysToExpiry = daysUntil(eventDate, now) ?? undefined
        break
      case 'last changed':
        processed.updatedDate = eventDate
        break
      case 'last update of RDAP database':
        processed.updatedDate ??= eventDate
        break
    }
  }

  if (rdapData.status?.length) {
    processed.domainStatus = rdapData.status.join(', ')
  }

  if (rdapData.nameservers) {
    processed.nameservers = rdapData.nameservers.map(ns => ns.ldhName?.toLowerCase()).filter(Boolean)
  }

  if (rdapData.secureDNS) {
    processed.dnssecStatus = rdapData.secureDNS.delegationSigned ? 'Signed' : 'Unsigned'
  }

  return processed
}

/** Look one domain up: the registry's own RDAP server first, then rdap.org */
export async function lookupDomain(domain: string): Promise<LookupResult> {
  const name = domain.trim().toLowerCase()
  if (!validateDomain(name)) {
    return { success: false, error: 'Format domain tidak valid' }
  }

  const baseUrls = rdapBaseUrls(name, await loadBootstrap())
  let lastError = 'Server RDAP tidak merespons'

  for (const baseUrl of baseUrls) {
    try {
      const rawData = await fetchRdap(`${baseUrl}domain/${name}`)
      return { success: true, data: processRDAPResponse(rawData, name), rawData, provider: baseUrl }
    } catch (error) {
      if (error instanceof NotFoundError) {
        // The registry itself says the domain isn't registered; other servers won't know better
        return { success: false, error: 'Domain tidak ditemukan di registry (belum terdaftar?)', provider: baseUrl }
      }
      lastError = error instanceof Error ? error.message : String(error)
      console.error(`RDAP ${baseUrl} failed for ${name}:`, lastError)
    }
  }

  return { success: false, error: `Semua server RDAP gagal: ${lastError}`, provider: 'all-providers-failed' }
}

/** Look several domains up, a few at a time */
export async function batchLookupDomains(
  domains: string[],
  onProgress?: (completed: number, total: number) => void
): Promise<Array<LookupResult & { domain: string }>> {
  const results: Array<LookupResult & { domain: string }> = []
  const maxConcurrent = 5

  for (let i = 0; i < domains.length; i += maxConcurrent) {
    const batch = domains.slice(i, i + maxConcurrent)
    const settled = await Promise.allSettled(batch.map(domain => lookupDomain(domain)))
    settled.forEach((result, index) => {
      const domain = batch[index]
      results.push(result.status === 'fulfilled'
        ? { domain, ...result.value }
        : { domain, success: false, error: result.reason instanceof Error ? result.reason.message : 'Unknown error' })
    })
    onProgress?.(Math.min(i + maxConcurrent, domains.length), domains.length)
  }

  return results
}

/** Whether cached WHOIS data is still fresh */
export function isCacheValid(cachedAt: Date, ttlHours = 24): boolean {
  return Date.now() - cachedAt.getTime() < ttlHours * 60 * 60 * 1000
}
