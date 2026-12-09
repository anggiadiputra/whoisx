// Client-side checks before a domain is sent to POST /api/domains

export function validateDomain(domain: string): string | null {
  if (!domain) return 'Nama domain wajib diisi'
  if (domain.length < 3) return 'Nama domain minimal 3 karakter'

  // Basic domain validation regex
  const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
  if (!domainRegex.test(domain)) return 'Masukkan nama domain yang valid'

  return null
}

// Bulk add: one domain per line (commas and spaces work too). Pasted URLs are reduced to their
// host, and repeats are dropped.
export function parseDomainList(text: string): string[] {
  const domains = text
    .split(/[\s,;]+/)
    .map(entry => entry.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/\.$/, ''))
    .filter(Boolean)
  return [...new Set(domains)]
}
