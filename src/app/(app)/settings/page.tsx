'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { PageSkeleton } from '@/components/page-skeleton'
import { PageHeader } from '@/components/page-header'
import { useAppName } from '@/components/app-name-provider'
import { APP_NAME_MAX_LENGTH } from '@/lib/app-name'
import { TurnstileWidget } from '@/components/turnstile-widget'
import { useDebounce } from '@/hooks/use-debounce'
import { 
  MessageSquare,
  Bell,
  SlidersHorizontal,
  Globe,
  Shield,
  Send,
  FileSearch,
  Clock,
  Smartphone,
  Loader2,
  Save,
  UserPlus,
  ShieldCheck
} from 'lucide-react'

interface SavedTurnstile {
  enabled: boolean
  siteKey: string
  secretKeySet: boolean
}

interface WhatsAppSettings {
  enabled: boolean
  // One or more numbers, comma-separated
  target: string
  notifyExpiry: boolean
  notifyWhois: boolean
  thresholds: {
    critical: number  // days
    warning: number   // days
    reminder: number  // days
  }
}

const DEFAULT_WHATSAPP: WhatsAppSettings = {
  enabled: false,
  target: '',
  notifyExpiry: true,
  notifyWhois: false,
  thresholds: { critical: 7, warning: 30, reminder: 90 },
}

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const { toast } = useToast()
  const router = useRouter()
  const appName = useAppName()
  const [appNameInput, setAppNameInput] = useState(appName)
  // Sign-up and Turnstile state live on the server; null until loaded
  const [registrationEnabled, setRegistrationEnabled] = useState<boolean | null>(null)
  const [savedRegistrationEnabled, setSavedRegistrationEnabled] = useState<boolean | null>(null)
  const [savedTurnstile, setSavedTurnstile] = useState<SavedTurnstile | null>(null)
  const [turnstileEnabled, setTurnstileEnabled] = useState(false)
  const [turnstileSiteKey, setTurnstileSiteKey] = useState('')
  // Blank keeps the saved secret; the server never sends it back
  const [turnstileSecretKey, setTurnstileSecretKey] = useState('')
  const [turnstileTestToken, setTurnstileTestToken] = useState('')
  const [turnstileResetKey, setTurnstileResetKey] = useState(0)
  const debouncedTurnstileSiteKey = useDebounce(turnstileSiteKey.trim(), 600)
  const [loading, setLoading] = useState(false)
  const [testLoading, setTestLoading] = useState(false)
  
  // WhatsApp settings live on the server; the token is write-only (blank keeps the saved one)
  const [whatsappSettings, setWhatsappSettings] = useState<WhatsAppSettings>(DEFAULT_WHATSAPP)
  const [savedWhatsapp, setSavedWhatsapp] = useState<WhatsAppSettings | null>(null)
  const [whatsappToken, setWhatsappToken] = useState('')
  const [whatsappTokenSet, setWhatsappTokenSet] = useState(false)
  const [reminderPreview, setReminderPreview] = useState<{ due: number; message: string | null } | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  useEffect(() => {
    if (session?.user?.role !== 'ADMIN') return
    fetch('/api/settings/whatsapp')
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        if (!result?.settings) return
        setWhatsappSettings(result.settings)
        setSavedWhatsapp(result.settings)
        setWhatsappTokenSet(result.tokenSet)
      })
      .catch(() => {
        // Leave the defaults; saving shows any error
      })
    fetch('/api/settings/general')
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        if (!result) return
        setRegistrationEnabled(result.registrationEnabled)
        setSavedRegistrationEnabled(result.registrationEnabled)
        setSavedTurnstile(result.turnstile)
        setTurnstileEnabled(result.turnstile.enabled)
        setTurnstileSiteKey(result.turnstile.siteKey)
      })
      .catch(() => {
        // Leave the sign-up switch disabled; saving other settings still works
      })
  }, [session])

  // Redirect if not authenticated
  if (status === 'loading') {
    return <PageSkeleton showStats={false} showTable={false} />
  }

  if (status === 'unauthenticated') {
    return (
      <div>
        <div className="w-full">
          <Card className="max-w-md mx-auto">
            <CardHeader className="text-center">
              <CardTitle className="text-center">Perlu masuk dulu</CardTitle>
              <CardDescription className="text-center">
                Masuk dulu buat buka pengaturan
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    )
  }

  // Only allow Admin users to access settings
  const userRole = session?.user?.role
  if (userRole !== 'ADMIN') {
    return (
      <div>
        <div className="w-full">
          <Card className="max-w-md mx-auto">
            <CardHeader className="text-center">
              <CardTitle className="text-center flex items-center justify-center">
                <Shield className="w-5 h-5 mr-2" />
                Akses ditolak
              </CardTitle>
              <CardDescription className="text-center">
                Cuma admin yang bisa buka pengaturan
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    )
  }

  const trimmedAppName = appNameInput.trim()
  const turnstileChanged = savedTurnstile !== null && (
    turnstileEnabled !== savedTurnstile.enabled ||
    turnstileSiteKey.trim() !== savedTurnstile.siteKey ||
    turnstileSecretKey.trim() !== ''
  )
  // Turning Turnstile on, or changing its keys while on, needs a passed test check first
  const turnstileNeedsCheck = turnstileEnabled && turnstileChanged

  const handleSaveSettings = async () => {
    if (!trimmedAppName) {
      toast({
        title: "Nama aplikasi belum diisi",
        description: "Isi dulu nama aplikasinya",
        variant: "destructive",
      })
      return
    }

    if (turnstileNeedsCheck && !turnstileTestToken) {
      toast({
        title: "Perlu cek Turnstile dulu",
        description: "Isi kedua key dan selesaikan pemeriksaan Turnstile di tab Keamanan sebelum menyimpan",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      // These settings are stored on the server; only send what changed
      const changes: {
        appName?: string
        registrationEnabled?: boolean
        turnstile?: { enabled: boolean; siteKey: string; secretKey: string; testToken: string }
      } = {}
      if (trimmedAppName !== appName) changes.appName = trimmedAppName
      if (registrationEnabled !== null && registrationEnabled !== savedRegistrationEnabled) {
        changes.registrationEnabled = registrationEnabled
      }
      if (turnstileChanged) {
        changes.turnstile = {
          enabled: turnstileEnabled,
          siteKey: turnstileSiteKey.trim(),
          secretKey: turnstileSecretKey.trim(),
          testToken: turnstileTestToken,
        }
      }

      if (Object.keys(changes).length > 0) {
        const response = await fetch('/api/settings/general', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(changes),
        })
        const result = await response.json().catch(() => ({}))
        if (!response.ok) {
          // A test token works once; get a fresh one for the next try
          if (changes.turnstile?.testToken) setTurnstileResetKey(key => key + 1)
          throw new Error(result.error || 'Gagal menyimpan pengaturan')
        }
        if (result.appName !== undefined) {
          setAppNameInput(result.appName)
          // Re-render the root layout so the sidebar and page title use the new name
          router.refresh()
        }
        if (result.registrationEnabled !== undefined) {
          setSavedRegistrationEnabled(result.registrationEnabled)
        }
        if (result.turnstile !== undefined) {
          setSavedTurnstile(result.turnstile)
          setTurnstileSiteKey(result.turnstile.siteKey)
          setTurnstileSecretKey('')
          setTurnstileTestToken('')
        }
      }

      const whatsappChanged = savedWhatsapp === null ||
        JSON.stringify(whatsappSettings) !== JSON.stringify(savedWhatsapp) ||
        whatsappToken.trim() !== ''
      if (whatsappChanged) {
        const response = await fetch('/api/settings/whatsapp', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ settings: whatsappSettings, token: whatsappToken.trim() }),
        })
        const result = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(result.error || 'Gagal menyimpan pengaturan WhatsApp')
        }
        setWhatsappSettings(result.settings)
        setSavedWhatsapp(result.settings)
        setWhatsappTokenSet(result.tokenSet)
        setWhatsappToken('')
      }
      
      toast({
        title: "Pengaturan tersimpan",
        description: "Pengaturan kamu sudah disimpan",
        variant: "default",
      })
    } catch (error) {
      toast({
        title: "Gagal menyimpan",
        description: (error instanceof Error && error.message) || "Gagal menyimpan pengaturan. Coba lagi, ya.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleTestMessage = async () => {
    setTestLoading(true)
    try {
      // Uses the number and token typed here, or the saved ones
      const response = await fetch('/api/notifications/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: whatsappSettings.target, token: whatsappToken.trim() }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(result.error || 'Gagal mengirim pesan tes')
      }
      toast({
        title: "Pesan tes terkirim",
        description: "Pesan tes WhatsApp berhasil dikirim. Cek ponsel kamu.",
        variant: "default",
      })
    } catch (error) {
      toast({
        title: "Tes gagal",
        description: error instanceof Error ? error.message : 'Gagal mengirim pesan tes',
        variant: "destructive",
      })
    } finally {
      setTestLoading(false)
    }
  }

  // What today's reminder would say, from the saved thresholds (nothing is sent)
  const handlePreviewReminder = async () => {
    setPreviewLoading(true)
    try {
      const response = await fetch('/api/cron/expiry-reminders')
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(result.error || 'Gagal memuat pratinjau')
      }
      setReminderPreview({ due: result.due, message: result.message })
    } catch (error) {
      toast({
        title: "Pratinjau gagal",
        description: error instanceof Error ? error.message : 'Gagal memuat pratinjau',
        variant: "destructive",
      })
    } finally {
      setPreviewLoading(false)
    }
  }

  return (
    <div>
      <div className="w-full">
        {/* Page Header */}
        <PageHeader className="mb-8"
          title="Pengaturan"
          description="Atur preferensi pengelolaan domain dan notifikasi kamu"
        />

        <Tabs defaultValue="general" className="space-y-6">
          {/* Two rows on phones, where four labels do not fit side by side */}
          <TabsList className="grid w-full grid-cols-2 bg-white shadow-card sm:grid-cols-4">
            <TabsTrigger value="general" className="flex items-center space-x-2 h-8">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Umum</span>
            </TabsTrigger>
            <TabsTrigger value="whatsapp" className="flex items-center space-x-2 h-8">
              <MessageSquare className="w-4 h-4" />
              <span>WhatsApp</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center space-x-2 h-8">
              <Bell className="w-4 h-4" />
              <span>Notifikasi</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center space-x-2 h-8">
              <Shield className="w-4 h-4" />
              <span>Keamanan</span>
            </TabsTrigger>
          </TabsList>

          {/* General Settings Tab */}
          <TabsContent value="general" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Globe className="w-5 h-5 text-violet" />
                  <span>Aplikasi</span>
                </CardTitle>
                <CardDescription>
                  Nama yang tampil di sidebar, halaman daftar, dan tab browser
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Label htmlFor="appName">Nama aplikasi</Label>
                <Input
                  id="appName"
                  placeholder="mis. Domain Manager"
                  maxLength={APP_NAME_MAX_LENGTH}
                  value={appNameInput}
                  onChange={(e) => setAppNameInput(e.target.value)}
                />
                <p className="text-xs text-muted">
                  Judul tab browser jadi &ldquo;Halaman | {trimmedAppName || appName}&rdquo;, misalnya &ldquo;Domain | {trimmedAppName || appName}&rdquo;
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* WhatsApp Settings Tab */}
          <TabsContent value="whatsapp" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Smartphone className="w-5 h-5 text-on-mint" />
                  <span>Integrasi WhatsApp</span>
                </CardTitle>
                <CardDescription>
                  Kirim peringatan domain dan server lewat API Fonnte
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Enable WhatsApp */}
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base font-medium">Aktifkan notifikasi WhatsApp</Label>
                    <p className="text-sm text-muted">Terima peringatan lewat WhatsApp</p>
                  </div>
                  <Switch
                    checked={whatsappSettings.enabled}
                    disabled={savedWhatsapp === null}
                    onCheckedChange={(checked) => 
                      setWhatsappSettings(prev => ({ ...prev, enabled: checked }))
                    }
                  />
                </div>

                {whatsappSettings.enabled && (
                  <>
                    {/* API Token */}
                    <div className="space-y-2">
                      <Label htmlFor="token">Token API Fonnte</Label>
                      <Input
                        id="token"
                        type="password"
                        autoComplete="off"
                        placeholder={whatsappTokenSet ? 'Token sudah tersimpan. Kosongkan kalau tidak diganti' : 'Masukkan token API Fonnte kamu'}
                        value={whatsappToken}
                        onChange={(e) => setWhatsappToken(e.target.value)}
                      />
                      <p className="text-xs text-muted">
                        Ambil token kamu di <a href="https://fonnte.com" target="_blank" rel="noopener noreferrer" className="text-violet hover:underline">fonnte.com</a>. Token disimpan di server dan tidak ditampilkan lagi.
                      </p>
                    </div>

                    {/* Phone Number */}
                    <div className="space-y-2">
                      <Label htmlFor="phone">Nomor WhatsApp tujuan</Label>
                      <Input
                        id="phone"
                        placeholder="mis. 082227097005"
                        value={whatsappSettings.target}
                        onChange={(e) => 
                          setWhatsappSettings(prev => ({ ...prev, target: e.target.value }))
                        }
                      />
                      <p className="text-xs text-muted">
                        Tanpa kode negara (bawaannya Indonesia +62). Pisahkan dengan koma untuk beberapa nomor.
                      </p>
                    </div>

                    {/* Test Message */}
                    <div className="pt-4 border-t">
                      <Button
                        onClick={handleTestMessage}
                        disabled={testLoading || !whatsappSettings.target.trim() || (!whatsappToken.trim() && !whatsappTokenSet)}
                        className="w-full"
                      >
                        {testLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Mengirim pesan tes…
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-2" />
                            Kirim pesan tes
                          </>
                        )}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Settings Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Bell className="w-5 h-5 text-violet" />
                  <span>Preferensi notifikasi</span>
                </CardTitle>
                <CardDescription>
                  Pilih kejadian apa saja yang dikabari lewat WhatsApp
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Notification Types */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center space-x-3">
                      <Clock className="w-5 h-5 text-st-no" />
                      <div>
                        <Label className="text-base font-medium">Pengingat harian kedaluwarsa</Label>
                        <p className="text-sm text-muted">Tiap hari jam 08.00 WIB, satu pesan berisi domain dan server yang mendekati kedaluwarsa</p>
                      </div>
                    </div>
                    <Switch
                      checked={whatsappSettings.notifyExpiry}
                      onCheckedChange={(checked) => 
                        setWhatsappSettings(prev => ({ ...prev, notifyExpiry: checked }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center space-x-3">
                      <FileSearch className="w-5 h-5 text-on-mint" />
                      <div>
                        <Label className="text-base font-medium">Tanggal kedaluwarsa berubah</Label>
                        <p className="text-sm text-muted">Saat cek WHOIS menemukan tanggal baru, biasanya karena domain sudah diperpanjang</p>
                      </div>
                    </div>
                    <Switch
                      checked={whatsappSettings.notifyWhois}
                      onCheckedChange={(checked) => 
                        setWhatsappSettings(prev => ({ ...prev, notifyWhois: checked }))
                      }
                    />
                  </div>
                </div>

                {/* Expiry Thresholds */}
                <div className="pt-6 border-t">
                  <h3 className="text-lg font-extrabold tracking-[-0.02em] mb-1">Kapan diingatkan</h3>
                  <p className="text-sm text-muted mb-4">
                    Sekali pada hari ke-{whatsappSettings.thresholds.reminder} dan ke-{whatsappSettings.thresholds.warning} sebelum kedaluwarsa, lalu setiap hari mulai {whatsappSettings.thresholds.critical} hari sebelumnya sampai seminggu setelah lewat.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="critical">Setiap hari mulai (hari)</Label>
                      <Input
                        id="critical"
                        type="number"
                        min="1"
                        max="30"
                        value={whatsappSettings.thresholds.critical}
                        onChange={(e) => 
                          setWhatsappSettings(prev => ({
                            ...prev,
                            thresholds: { ...prev.thresholds, critical: parseInt(e.target.value) || 7 }
                          }))
                        }
                      />
                      <Badge variant="destructive" className="text-xs">Mendesak</Badge>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="warning">Peringatan (hari)</Label>
                      <Input
                        id="warning"
                        type="number"
                        min="1"
                        max="180"
                        value={whatsappSettings.thresholds.warning}
                        onChange={(e) => 
                          setWhatsappSettings(prev => ({
                            ...prev,
                            thresholds: { ...prev.thresholds, warning: parseInt(e.target.value) || 30 }
                          }))
                        }
                      />
                      <Badge variant="secondary" className="text-xs">Penting</Badge>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="reminder">Pengingat awal (hari)</Label>
                      <Input
                        id="reminder"
                        type="number"
                        min="1"
                        max="365"
                        value={whatsappSettings.thresholds.reminder}
                        onChange={(e) => 
                          setWhatsappSettings(prev => ({
                            ...prev,
                            thresholds: { ...prev.thresholds, reminder: parseInt(e.target.value) || 90 }
                          }))
                        }
                      />
                      <Badge variant="outline" className="text-xs">Info</Badge>
                    </div>
                  </div>
                </div>

                {/* Preview of today's reminder */}
                <div className="pt-6 border-t space-y-3">
                  <Button variant="outline" onClick={handlePreviewReminder} disabled={previewLoading}>
                    {previewLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileSearch className="w-4 h-4 mr-2" />}
                    Lihat pesan pengingat hari ini
                  </Button>
                  <p className="text-xs text-muted">Memakai batas yang sudah disimpan. Tidak ada pesan yang dikirim.</p>
                  {reminderPreview && (
                    reminderPreview.message ? (
                      <pre className="whitespace-pre-wrap rounded-lg bg-muted/10 border p-4 text-sm font-sans">{reminderPreview.message}</pre>
                    ) : (
                      <p className="text-sm text-muted">Hari ini tidak ada domain atau server yang perlu diingatkan.</p>
                    )
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Settings Tab */}
          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Shield className="w-5 h-5 text-on-mint" />
                  <span>Pengaturan keamanan</span>
                </CardTitle>
                <CardDescription>
                  Siapa yang boleh daftar, dan perlindungan bot saat masuk
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Public sign-up */}
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center space-x-3">
                    <UserPlus className="w-5 h-5 text-violet" />
                    <div>
                      <Label htmlFor="registrationEnabled" className="text-base font-medium">Pendaftaran publik</Label>
                      <p className="text-sm text-muted">
                        Siapa pun bisa bikin akun Staf dari halaman masuk. Kalau dimatikan, tambah pengguna dari halaman Pengguna.
                      </p>
                    </div>
                  </div>
                  <Switch
                    id="registrationEnabled"
                    checked={registrationEnabled ?? false}
                    disabled={registrationEnabled === null}
                    onCheckedChange={setRegistrationEnabled}
                  />
                </div>

                {/* Turnstile */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center space-x-3">
                      <ShieldCheck className="w-5 h-5 text-on-peach" />
                      <div>
                        <div className="flex items-center gap-2">
                          <Label htmlFor="turnstileEnabled" className="text-base font-medium">Cloudflare Turnstile</Label>
                          <Badge variant={savedTurnstile?.enabled ? 'default' : 'secondary'}>
                            {savedTurnstile?.enabled ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted">
                          Pemeriksaan bot di form masuk. Buat widget untuk domain ini di dashboard Cloudflare (Turnstile → Add widget), lalu tempel key-nya di sini.
                        </p>
                      </div>
                    </div>
                    <Switch
                      id="turnstileEnabled"
                      checked={turnstileEnabled}
                      disabled={savedTurnstile === null}
                      onCheckedChange={setTurnstileEnabled}
                    />
                  </div>

                  {turnstileEnabled && (
                    <div className="space-y-4 pl-8">
                      <div className="space-y-2">
                        <Label htmlFor="turnstileSiteKey">Site key</Label>
                        <Input
                          id="turnstileSiteKey"
                          placeholder="0x4AAAAAAA..."
                          autoComplete="off"
                          value={turnstileSiteKey}
                          onChange={(e) => {
                            setTurnstileSiteKey(e.target.value)
                            setTurnstileTestToken('')
                          }}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="turnstileSecretKey">Secret key</Label>
                        <Input
                          id="turnstileSecretKey"
                          type="password"
                          placeholder={savedTurnstile?.secretKeySet ? 'Sudah tersimpan. Kosongkan kalau nggak mau ganti' : '0x4AAAAAAA...'}
                          autoComplete="new-password"
                          value={turnstileSecretKey}
                          onChange={(e) => setTurnstileSecretKey(e.target.value)}
                        />
                        <p className="text-xs text-muted">Disimpan di server dan nggak bakal ditampilkan lagi</p>
                      </div>

                      {turnstileNeedsCheck && debouncedTurnstileSiteKey && (
                        <div className="space-y-2">
                          <p className="text-sm text-muted">
                            Selesaikan pemeriksaan ini dulu, baru simpan. Ini memastikan key-nya jalan di domain ini, jadi key yang salah nggak bikin kamu terkunci dari halaman masuk.
                          </p>
                          <TurnstileWidget
                            key={debouncedTurnstileSiteKey}
                            siteKey={debouncedTurnstileSiteKey}
                            onToken={setTurnstileTestToken}
                            resetKey={turnstileResetKey}
                            className="flex"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Save Button */}
        <div className="flex justify-end pt-6">
          <Button
            onClick={handleSaveSettings}
            disabled={loading}
            size="lg"
            className="min-w-[120px]"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Menyimpan…
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Simpan pengaturan
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
