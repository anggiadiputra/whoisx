// The token the scheduled (Cron) handler in worker.ts sends to /api/cron/expiry-reminders.
// Derived from NEXTAUTH_SECRET, so no extra secret has to be set up; it is never shown anywhere.
// Uses Web Crypto only, because worker.ts imports it outside the Next.js bundle.

const PURPOSE = 'whoisx:cron:expiry-reminders'

export async function cronAuthToken(secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(PURPOSE))
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
}

/** Constant-time comparison of the Authorization header against the expected token */
export async function isValidCronRequest(authorization: string | null, secret: string | undefined): Promise<boolean> {
  if (!authorization || !secret) return false
  const expected = `Bearer ${await cronAuthToken(secret)}`
  if (authorization.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= authorization.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}
