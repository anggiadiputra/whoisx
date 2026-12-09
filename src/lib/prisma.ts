import { PrismaClient } from '@prisma/client'
import { PrismaD1 } from '@prisma/adapter-d1'
import { getCloudflareContext } from '@opennextjs/cloudflare'

// One client per REQUEST, keyed by the request's ExecutionContext (`ctx`).
// A client shared across requests breaks on Workers: its first query starts promises inside
// one request, and other requests that await them hang once that request ends ("Worker's code
// had hung"). In `next dev` (initOpenNextCloudflareForDev in next.config.ts) the context
// is simulated, which is fine for a single Node process.
const clients = new WeakMap<object, PrismaClient>()

function getClient(): PrismaClient {
  const { env, ctx } = getCloudflareContext()
  const key = (ctx as object | undefined) ?? env
  let client = clients.get(key)
  if (!client) {
    client = new PrismaClient({ adapter: new PrismaD1(env.DB) })
    clients.set(key, client)
  }
  return client
}

// Resolves the client on every access, so callers keep using `prisma.user...` as before
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getClient()
    const value = Reflect.get(client, property, client)
    return typeof value === 'function' ? value.bind(client) : value
  },
})
