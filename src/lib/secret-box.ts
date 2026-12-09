// Encryption for stored server and website passwords (AES-256-GCM, Web Crypto).
// The key is derived (HKDF) from NEXTAUTH_SECRET, so no extra secret has to be set up.
// Changing NEXTAUTH_SECRET makes stored passwords unreadable: they show as empty and must be re-entered.
//
// Stored format: "enc:v1:<iv base64>:<ciphertext base64>". Anything else is a password saved before
// encryption existed; it is returned as is and re-encrypted the next time a list is loaded.

const PREFIX = 'enc:v1:'
const INFO = 'whoisx:stored-credentials:v1'

// Derived keys are cached as finished CryptoKey values, never as pending promises:
// on Workers a promise started in one request must not be awaited by another.
const keys = new Map<string, CryptoKey>()

async function getKey(secret: string): Promise<CryptoKey> {
  const cached = keys.get(secret)
  if (cached) return cached
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'HKDF', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(INFO) },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
  keys.set(secret, key)
  return key
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), char => char.charCodeAt(0))
}

function requireSecret(secret: string | undefined): string {
  if (!secret) throw new Error('NEXTAUTH_SECRET is not set; cannot encrypt stored passwords')
  return secret
}

export function isEncrypted(value: string | null | undefined): boolean {
  return !!value && value.startsWith(PREFIX)
}

/** Encrypt a password for storage; null/empty stays null */
export async function encryptSecret(plain: string | null | undefined, secret = process.env.NEXTAUTH_SECRET): Promise<string | null> {
  if (!plain) return null
  if (isEncrypted(plain)) return plain
  const key = await getKey(requireSecret(secret))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain))
  return `${PREFIX}${toBase64(iv)}:${toBase64(new Uint8Array(cipher))}`
}

/** Decrypt a stored password. Legacy plaintext is returned as is; undecryptable values become null. */
export async function decryptSecret(stored: string | null | undefined, secret = process.env.NEXTAUTH_SECRET): Promise<string | null> {
  if (!stored) return null
  if (!isEncrypted(stored)) return stored
  try {
    const [ivText, cipherText] = stored.slice(PREFIX.length).split(':')
    const key = await getKey(requireSecret(secret))
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(ivText) }, key, fromBase64(cipherText))
    return new TextDecoder().decode(plain)
  } catch (error) {
    console.error('Stored password could not be decrypted (was NEXTAUTH_SECRET changed?):', error)
    return null
  }
}
