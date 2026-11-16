'use client'

import { useMemo } from 'react'
import { Globe } from 'lucide-react'
import { SearchCombobox } from '@/components/search-combobox'

interface DomainOption {
  id: string
  domain: string
}

interface DomainComboboxProps {
  domains: DomainOption[]
  value: string
  onChange: (domainId: string) => void
  id?: string
  placeholder?: string
}

/** Domain picker with live search. */
export function DomainCombobox({
  domains,
  value,
  onChange,
  id,
  placeholder = 'Pilih domain',
}: DomainComboboxProps) {
  const options = useMemo(
    () => domains.map((d) => ({ id: d.id, label: d.domain, icon: Globe })),
    [domains]
  )

  return (
    <SearchCombobox
      id={id}
      options={options}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      searchPlaceholder="Cari domain…"
      emptyText="Domain nggak ketemu."
      noOptionsText="Belum ada domain."
    />
  )
}
