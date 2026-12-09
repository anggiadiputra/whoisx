import { describe, expect, it } from 'vitest'
import { parseBootstrap, processRDAPResponse, rdapBaseUrls, validateDomain, type RDAPResponse } from '@/lib/rdap'

describe('validateDomain', () => {
  it.each(['contoh.com', 'x.com', 'toko-online.co.id', 'a1.web.id', 'example.xn--p1ai', 'EXAMPLE.COM'])('accepts %s', domain => {
    expect(validateDomain(domain)).toBe(true)
  })

  it.each(['', 'localhost', '-awal.com', 'akhir-.com', 'spasi kosong.com', 'contoh.c0m', 'contoh..com', `${'a'.repeat(64)}.com`])(
    'rejects %s',
    domain => {
      expect(validateDomain(domain)).toBe(false)
    }
  )
})

describe('rdapBaseUrls', () => {
  const services = parseBootstrap({
    services: [
      [['com', 'net'], ['https://rdap.verisign.com/com/v1/']],
      [['id'], ['http://rdap.pandi.id/rdap', 'https://rdap.pandi.id/rdap']],
    ],
  })

  it('uses the registry from the bootstrap, then rdap.org', () => {
    expect(rdapBaseUrls('contoh.com', services)).toEqual(['https://rdap.verisign.com/com/v1/', 'https://rdap.org/'])
  })

  it('matches second-level names by their TLD and prefers https', () => {
    expect(rdapBaseUrls('toko.co.id', services)).toEqual(['https://rdap.pandi.id/rdap/', 'https://rdap.org/'])
  })

  it('falls back to rdap.org for unknown TLDs or without a bootstrap', () => {
    expect(rdapBaseUrls('contoh.io', services)).toEqual(['https://rdap.org/'])
    expect(rdapBaseUrls('contoh.com', null)).toEqual(['https://rdap.org/'])
  })
})

describe('processRDAPResponse', () => {
  const response: RDAPResponse = {
    objectClassName: 'domain',
    ldhName: 'CONTOH.COM',
    status: ['client transfer prohibited', 'active'],
    events: [
      { eventAction: 'registration', eventDate: '2020-01-15T00:00:00Z' },
      { eventAction: 'expiration', eventDate: '2026-12-20T00:00:00Z' },
      { eventAction: 'last update of RDAP database', eventDate: '2026-12-01T00:00:00Z' },
      { eventAction: 'last changed', eventDate: '2025-01-10T00:00:00Z' },
    ],
    nameservers: [
      { objectClassName: 'nameserver', ldhName: 'NS1.CONTOH.COM' },
      { objectClassName: 'nameserver', ldhName: 'NS2.CONTOH.COM' },
    ],
    entities: [
      {
        objectClassName: 'entity',
        roles: ['registrar'],
        vcardArray: ['vcard', [['version', {}, 'text', '4.0'], ['fn', {}, 'text', 'Registrar Contoh']]],
        links: [{ value: '', rel: 'related', href: 'whois.contoh.net', type: 'application/whois' }],
      },
    ],
    secureDNS: { delegationSigned: false },
  }

  it('extracts the stored fields', () => {
    const data = processRDAPResponse(response, 'Contoh.com', new Date('2026-12-10T02:00:00Z'))
    expect(data).toMatchObject({
      domain: 'contoh.com',
      registrar: 'Registrar Contoh',
      registrarWhoisServer: 'whois.contoh.net',
      domainStatus: 'client transfer prohibited, active',
      nameservers: ['ns1.contoh.com', 'ns2.contoh.com'],
      dnssecStatus: 'Unsigned',
      daysToExpiry: 10,
    })
    expect(data.createdDate?.toISOString()).toBe('2020-01-15T00:00:00.000Z')
    // "last changed" wins over the RDAP database timestamp, whatever the order
    expect(data.updatedDate?.toISOString()).toBe('2025-01-10T00:00:00.000Z')
  })

  it('falls back to the IANA registrar id', () => {
    const data = processRDAPResponse(
      { objectClassName: 'domain', entities: [{ objectClassName: 'entity', roles: ['registrar'], publicIds: [{ type: 'IANA Registrar ID', identifier: '1234' }] }] },
      'contoh.com'
    )
    expect(data.registrar).toBe('Registrar ID: 1234')
  })
})
