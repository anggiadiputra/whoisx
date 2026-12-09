import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, PRIVATE_CACHE_CONTROL } from '@/lib/permissions'
import { getWhatsAppSettings, getWhatsAppToken, parseWhatsAppSettings, saveWhatsAppSettings } from '@/lib/whatsapp'

// GET /api/settings/whatsapp - WhatsApp settings (Admin only). The token itself is never returned.
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const [settings, token] = await Promise.all([getWhatsAppSettings(), getWhatsAppToken()])
    return NextResponse.json(
      { success: true, settings, tokenSet: !!token },
      { headers: { 'Cache-Control': PRIVATE_CACHE_CONTROL } }
    )
  } catch (err) {
    console.error('Error fetching WhatsApp settings:', err)
    return NextResponse.json({ success: false, error: 'Gagal memuat pengaturan. Coba lagi, ya.' }, { status: 500 })
  }
}

// PUT /api/settings/whatsapp - Save WhatsApp settings; a blank token keeps the saved one
export async function PUT(request: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const body = await request.json()
    const parsed = parseWhatsAppSettings(body.settings)
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 })
    }

    const token = typeof body.token === 'string' ? body.token : undefined
    if (parsed.value.enabled && !token?.trim() && !(await getWhatsAppToken())) {
      return NextResponse.json({ success: false, error: 'Isi token API Fonnte dulu' }, { status: 400 })
    }

    await saveWhatsAppSettings(parsed.value, token)
    return NextResponse.json({ success: true, settings: parsed.value, tokenSet: !!(token?.trim() || (await getWhatsAppToken())) })
  } catch (err) {
    console.error('Error saving WhatsApp settings:', err)
    return NextResponse.json({ success: false, error: 'Gagal menyimpan pengaturan. Coba lagi, ya.' }, { status: 500 })
  }
}
