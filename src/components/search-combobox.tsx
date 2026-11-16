'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ComboboxOption {
  /** "" is a valid id, e.g. for a "none" / "inherit" choice */
  id: string
  label: string
  /** Secondary text under the label; also searched */
  hint?: string
  icon?: LucideIcon
}

interface SearchComboboxProps {
  options: ComboboxOption[]
  value: string
  onChange: (id: string) => void
  /** Lets a <Label htmlFor> point at the trigger */
  id?: string
  placeholder?: string
  searchPlaceholder?: string
  /** Shown when the search matches nothing */
  emptyText?: string
  /** Shown when there are no options at all */
  noOptionsText?: string
}

/**
 * Single-select picker with live search. Rendered inline (no portal) so it keeps
 * working inside a Radix Dialog's focus trap.
 */
export function SearchCombobox({
  options,
  value,
  onChange,
  id,
  placeholder = 'Pilih',
  searchPlaceholder = 'Cari…',
  emptyText = 'Nggak ketemu.',
  noOptionsText = 'Belum ada pilihan.',
}: SearchComboboxProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const listId = useId()

  const selected = options.find((o) => o.id === value)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (o) => o.label.toLowerCase().includes(q) || o.hint?.toLowerCase().includes(q)
    )
  }, [options, query])

  const close = (refocus = true) => {
    setOpen(false)
    setQuery('')
    if (refocus) triggerRef.current?.focus()
  }

  const openList = () => {
    setActiveIndex(Math.max(0, options.findIndex((o) => o.id === value)))
    setOpen(true)
  }

  const pick = (optionId: string) => {
    onChange(optionId)
    close()
  }

  useEffect(() => {
    if (!open) return

    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false)
    }
    // Capture on window so Escape closes the list before the dialog sees it
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex])

  const onSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      // Never submit the surrounding form from the search box
      e.preventDefault()
      const option = filtered[activeIndex]
      if (option) pick(option.id)
    } else if (e.key === 'Tab') {
      close(false)
    }
  }

  const SelectedIcon = selected?.icon

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? close() : openList())}
        className={cn(
          'flex h-12 w-full items-center justify-between gap-2 rounded-2xl border-2 border-transparent bg-cream px-4 text-left text-base font-semibold text-ink outline-none transition focus:border-violet focus:bg-white md:text-[15px]',
          open && 'border-violet bg-white',
          !selected && 'font-medium text-muted'
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {SelectedIcon && <SelectedIcon className="size-4 shrink-0" />}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown className="size-5 shrink-0 text-muted" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-tile bg-white text-ink shadow-float ring-1 ring-ink/5">
          <div className="flex items-center gap-2 border-b border-sand px-3">
            <Search className="size-4 shrink-0 text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={onSearchKeyDown}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder.replace(/…$/, '')}
              aria-autocomplete="list"
              aria-controls={listId}
              autoComplete="off"
              spellCheck={false}
              className="h-11 w-full bg-transparent text-base font-semibold text-ink outline-none placeholder:font-medium placeholder:text-muted md:text-sm"
            />
          </div>

          <ul ref={listRef} id={listId} role="listbox" className="max-h-60 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-[13px] font-medium text-muted">
                {options.length === 0 ? noOptionsText : emptyText}
              </li>
            ) : (
              filtered.map((option, index) => {
                const Icon = option.icon
                return (
                  <li
                    key={option.id || '__none'}
                    role="option"
                    aria-selected={option.id === value}
                    data-index={index}
                    onMouseEnter={() => setActiveIndex(index)}
                    // mousedown keeps focus in the search box until the pick lands
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(option.id)}
                    className={cn(
                      'relative flex cursor-pointer select-none items-center gap-2 rounded-xl py-2 pl-9 pr-3 text-[13px] font-bold',
                      index === activeIndex && 'bg-lilac text-violet-dark'
                    )}
                  >
                    {option.id === value && <Check className="absolute left-3 size-4" />}
                    {Icon && <Icon className="size-4 shrink-0" />}
                    <span className="min-w-0">
                      <span className="block truncate">{option.label}</span>
                      {option.hint && (
                        <span className="block truncate text-xs font-medium text-muted">{option.hint}</span>
                      )}
                    </span>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
