// WhatsApp notifications through Fonnte (fonnte.com). Settings live in app_settings on the
// server; the API token is write-only and never sent back to the browser.

import { prisma } from '@/lib/prisma'
import { getAppName } from '@/lib/app-settings'
import { buildExpiryChangedMessage, type ExpiryThresholds } from '@/lib/expiry-reminders'

const SETTINGS_KEY = 'whatsapp'
const TOKEN_KEY = 'whatsappToken'
const FONNTE_SEND_URL = 'https://api.fonnte.com/send'

export interface WhatsAppSettings {
  enabled: boolean
  /** One or more numbers, comma-separated, e.g. "0812xxxx,0813xxxx" */
  target: string
  /** Daily reminder about domains and servers that are about to expire */
  notifyExpiry: boolean
  /** A message when a WHOIS refresh finds a new expiry date */
  notifyWhois: boolean
  thresholds: ExpiryThresholds
}

export const DEFAULT_WHATSAPP_SETTINGS: WhatsAppSettings = {
  enabled: false,
  target: '',
  notifyExpiry: true,
  notifyWhois: false,
  thresholds: { critical: 7, warning: 30, reminder: 90 },
}

async function readSetting(key: string): Promise<string | null> {
  const row = await prisma.appSetting.findUnique({ where: { key } })
  return row?.value ?? null
}

async function writeSetting(key: string, value: string) {
  await prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } })
}

export async function getWhatsAppSettings(): Promise<WhatsAppSettings> {
  const raw = await readSetting(SETTINGS_KEY)
  if (!raw) return DEFAULT_WHATSAPP_SETTINGS
  try {
    const saved = JSON.parse(raw) as Partial<WhatsAppSettings>
    return {
      ...DEFAULT_WHATSAPP_SETTINGS,
      ...saved,
      thresholds: { ...DEFAULT_WHATSAPP_SETTINGS.thresholds, ...saved.thresholds },
    }
  } catch {
    return DEFAULT_WHATSAPP_SETTINGS
  }
}

export async function getWhatsAppToken(): Promise<string | null> {
  return readSetting(TOKEN_KEY)
}

type ParseResult = { ok: true; value: WhatsAppSettings } | { ok: false; error: string }

/** Validate settings sent by the Settings page */
export function parseWhatsAppSettings(input: unknown): ParseResult {
  if (!input || typeof input !== 'object') return { ok: false, error: 'Data pengaturan tidak valid' }
  const body = input as Record<string, unknown>
  const thresholds = (body.thresholds ?? {}) as Record<string, unknown>

  const target = typeof body.target === 'string'
    ? body.target.split(',').map(part => part.replace(/[^\d+]/g, '')).filter(Boolean).join(',')
    : ''

  const day = (value: unknown, fallback: number, max: number) => {
    const n = Math.round(Number(value))
    return Number.isFinite(n) && n >= 1 && n <= max ? n : fallback
  }
  const value: WhatsAppSettings = {
    enabled: body.enabled === true,
    target,
    notifyExpiry: body.notifyExpiry !== false,
    notifyWhois: body.notifyWhois === true,
    thresholds: {
      critical: day(thresholds.critical, 7, 30),
      warning: day(thresholds.warning, 30, 180),
      reminder: day(thresholds.reminder, 90, 365),
    },
  }

  if (value.enabled && !value.target) {
    return { ok: false, error: 'Isi nomor WhatsApp tujuan dulu' }
  }
  return { ok: true, value }
}

export async function saveWhatsAppSettings(settings: WhatsAppSettings, token?: string) {
  await writeSetting(SETTINGS_KEY, JSON.stringify(settings))
  // Blank keeps the saved token
  if (token && token.trim()) await writeSetting(TOKEN_KEY, token.trim())
}

/** Send one message through Fonnte. Throws with Fonnte's reason when it refuses. */
export async function sendWhatsApp(token: string, target: string, message: string): Promise<void> {
  const body = new FormData()
  body.append('target', target)
  body.append('message', message)
  body.append('countryCode', '62')

  const response = await fetch(FONNTE_SEND_URL, {
    method: 'POST',
    headers: { Authorization: token },
    body,
    signal: AbortSignal.timeout(15000),
  })
  const result = (await response.json().catch(() => ({}))) as { status?: boolean; reason?: string }
  if (!response.ok || !result.status) {
    throw new Error(result.reason || `Fonnte menolak permintaan (${response.status})`)
  }
}

/** Settings and token when notifications are switched on and complete, otherwise null */
export async function getActiveWhatsApp(): Promise<{ settings: WhatsAppSettings; token: string } | null> {
  const [settings, token] = await Promise.all([getWhatsAppSettings(), getWhatsAppToken()])
  if (!settings.enabled || !settings.target || !token) return null
  return { settings, token }
}

/** Tell the team a domain's expiry date changed. Never throws: a failed message must not fail the refresh. */
export async function notifyWhoisUpdated(domain: string, before: Date | null, after: Date | null) {
  try {
    const active = await getActiveWhatsApp()
    if (!active?.settings.notifyWhois) return
    const message = buildExpiryChangedMessage(domain, before, after, await getAppName())
    await sendWhatsApp(active.token, active.settings.target, message)
  } catch (error) {
    console.error('WhatsApp WHOIS notification failed:', error)
  }
}
