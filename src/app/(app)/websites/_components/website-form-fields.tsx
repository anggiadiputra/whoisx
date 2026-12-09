import { Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SubdomainField } from '@/components/subdomain-field'
import { DomainCombobox } from '@/components/domain-combobox'
import { SearchCombobox } from '@/components/search-combobox'
import { serverOptionsFor } from './helpers'
import type { Domain, NewWebsite, ServerSummary, WebsiteFieldSetter } from './types'

interface WebsiteFormFieldsProps {
  form: NewWebsite
  onFieldChange: WebsiteFieldSetter
  domains: Domain[]
  servers: ServerSummary[]
  /** Shows a spinner in place of the domain picker */
  loadingDomains?: boolean
  /** Prefix for input ids, e.g. "edit" gives "editSiteName"; none gives "siteName" */
  idPrefix?: string
}

/** The fields shared by the add and edit website dialogs */
export function WebsiteFormFields({
  form,
  onFieldChange,
  domains,
  servers,
  loadingDomains = false,
  idPrefix = ''
}: WebsiteFormFieldsProps) {
  const fieldId = (name: string) =>
    idPrefix ? `${idPrefix}${name.charAt(0).toUpperCase()}${name.slice(1)}` : name

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Site Name */}
      <div className="space-y-2">
        <Label htmlFor={fieldId('siteName')}>Nama situs *</Label>
        <Input
          id={fieldId('siteName')}
          placeholder="mis. Blog Perusahaan"
          value={form.siteName}
          onChange={(e) => onFieldChange('siteName', e.target.value)}
        />
      </div>

      {/* Domain Selection */}
      <div className="space-y-2">
        <Label>Domain *</Label>
        {loadingDomains ? (
          <div className="flex items-center justify-center py-2">
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            <span className="text-sm text-muted">Memuat domain…</span>
          </div>
        ) : (
          <DomainCombobox
            domains={domains}
            value={form.domainId}
            onChange={(value) => onFieldChange('domainId', value)}
          />
        )}
      </div>

      {/* Subdomain: full width so the address preview fits */}
      <div className="md:col-span-2">
        <SubdomainField
          id={fieldId('subdomain')}
          value={form.subdomain}
          onChange={(value) => onFieldChange('subdomain', value)}
          domain={domains.find(d => d.id === form.domainId)?.domain}
        />
      </div>

      {/* Server: empty follows the domain's server */}
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor={fieldId('serverId')}>Server (VPS atau Hosting)</Label>
        <SearchCombobox
          id={fieldId('serverId')}
          options={serverOptionsFor(form.domainId, domains, servers)}
          value={form.serverId}
          onChange={(value) => onFieldChange('serverId', value)}
          searchPlaceholder="Cari server…"
          emptyText="Server nggak ketemu."
        />
        <p className="text-sm text-muted">Pilih server lain kalau website ini nggak jalan di server domainnya.</p>
      </div>

      {/* Username */}
      <div className="space-y-2">
        <Label htmlFor={fieldId('username')}>Username</Label>
        <Input
          id={fieldId('username')}
          placeholder="admin"
          value={form.username}
          onChange={(e) => onFieldChange('username', e.target.value)}
        />
      </div>

      {/* Password */}
      <div className="space-y-2">
        <Label htmlFor={fieldId('password')}>Kata sandi</Label>
        <Input
          id={fieldId('password')}
          type="password"
          placeholder="••••••••"
          value={form.password}
          onChange={(e) => onFieldChange('password', e.target.value)}
        />
      </div>

      {/* CMS */}
      <div className="space-y-2">
        <Label htmlFor={fieldId('cms')}>CMS</Label>
        <Select
          value={form.cms}
          onValueChange={(value) => onFieldChange('cms', value)}
        >
          <SelectTrigger id={fieldId('cms')}>
            <SelectValue placeholder="Pilih CMS" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Tidak ada</SelectItem>
            <SelectItem value="WordPress">WordPress</SelectItem>
            <SelectItem value="Laravel">Laravel</SelectItem>
            <SelectItem value="CodeIgniter">CodeIgniter</SelectItem>
            <SelectItem value="React">React</SelectItem>
            <SelectItem value="Next.js">Next.js</SelectItem>
            <SelectItem value="Vue.js">Vue.js</SelectItem>
            <SelectItem value="Nuxt.js">Nuxt.js</SelectItem>
            <SelectItem value="Drupal">Drupal</SelectItem>
            <SelectItem value="Joomla">Joomla</SelectItem>
            <SelectItem value="Custom">Kustom</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Status */}
      <div className="space-y-2">
        <Label>Status</Label>
        <Select
          value={form.status}
          onValueChange={(value) => onFieldChange('status', value)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ACTIVE">Aktif</SelectItem>
            <SelectItem value="INACTIVE">Nonaktif</SelectItem>
            <SelectItem value="MAINTENANCE">Pemeliharaan</SelectItem>
            <SelectItem value="DEVELOPMENT">Pengembangan</SelectItem>
            <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Description */}
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor={fieldId('description')}>Deskripsi</Label>
        <Input
          id={fieldId('description')}
          placeholder="Deskripsi singkat website"
          value={form.description}
          onChange={(e) => onFieldChange('description', e.target.value)}
        />
      </div>

      {/* Live Status */}
      <div className="space-y-2 md:col-span-2">
        <div className="flex items-center space-x-2">
          <Switch
            id={fieldId('isLive')}
            checked={form.isLive}
            onCheckedChange={(checked) => onFieldChange('isLive', checked)}
          />
          <Label htmlFor={fieldId('isLive')}>Website sudah online</Label>
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor={fieldId('notes')}>Catatan</Label>
        <Textarea
          id={fieldId('notes')}
          placeholder="Catatan tambahan soal website ini…"
          value={form.notes}
          onChange={(e) => onFieldChange('notes', e.target.value)}
          rows={3}
        />
      </div>
    </div>
  )
}
