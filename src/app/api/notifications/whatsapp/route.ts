import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/permissions'
import { getAppName } from '@/lib/app-settings'
import { getWhatsAppSettings, getWhatsAppToken, sendWhatsApp } from '@/lib/whatsapp'

// POST /api/notifications/whatsapp - Send a test message (Admin only).
// Number and token from the form are used when given, so they can be tried before saving.
export async function POST(request: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const body = await request.json().catch(() => ({}))
    const [settings, savedToken] = await Promise.all([getWhatsAppSettings(), getWhatsAppToken()])
    const target = (typeof body.target === 'string' && body.target.trim()) || settings.target
    const token = (typeof body.token === 'string' && body.token.trim()) || savedToken

    if (!target || !token) {
      return NextResponse.json({ success: false, error: 'Nomor WhatsApp dan token wajib diisi' }, { status: 400 })
    }

    const appName = await getAppName()
    await sendWhatsApp(token, target, `🔔 Pesan tes dari ${appName}\n\nKalau pesan ini sampai, notifikasi WhatsApp sudah siap dipakai. ✅`)
    return NextResponse.json({ success: true, message: 'Pesan tes terkirim' })
  } catch (err) {
    console.error('Error sending WhatsApp test:', err)
    return NextResponse.json({
      success: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim pesan tes. Coba lagi, ya.'
    }, { status: 502 })
  }
}
