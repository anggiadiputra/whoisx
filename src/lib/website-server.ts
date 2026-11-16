import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

const serverSelect = {
  id: true,
  serverName: true,
  serverType: true,
  provider: true,
  ipAddress: true,
} satisfies Prisma.ServerSelect

/**
 * What the websites API returns with each site: its own server (if set) and its
 * domain's server, so the client can show where it runs and whether that is inherited.
 */
export const websiteInclude = {
  domain: {
    select: {
      id: true,
      domain: true,
      expiryDate: true,
      status: true,
      server: { select: serverSelect },
    },
  },
  server: { select: serverSelect },
} satisfies Prisma.WebsiteInclude

type ServerIdResult =
  | { ok: true; value: string | null | undefined }
  | { ok: false; error: string; status: number }

/**
 * Reads `serverId` from a request body.
 * undefined → leave as is, "" or null → follow the domain's server, an id → must exist.
 */
export async function resolveServerId(raw: unknown): Promise<ServerIdResult> {
  if (raw === undefined) return { ok: true, value: undefined }
  if (raw === null || raw === '') return { ok: true, value: null }
  if (typeof raw !== 'string') return { ok: false, error: 'Server tidak valid', status: 400 }

  const server = await prisma.server.findUnique({ where: { id: raw }, select: { id: true } })
  if (!server) return { ok: false, error: 'Server tidak ditemukan', status: 404 }
  return { ok: true, value: server.id }
}
