import React, { useState, useRef, useEffect, useCallback } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { ChevronDown, Search } from 'lucide-react'

const inputBaseClass = clsx(
  DesignTokens.typography.body,
  'w-full rounded-lg border-2 border-japhub-gray-medium bg-neutral-50 px-4 py-3 font-sans text-japhub-text outline-none transition-all duration-200 placeholder:text-japhub-gray-medium focus:border-japhub-gray-dark focus:bg-white focus:ring-2 focus:ring-japhub-gray-dark/25',
)

interface SearchableSelectProps {
  options: string[]
  value: string | string[] | null | undefined
  onChange: (value: string | string[]) => void
  multiple?: boolean
  placeholder?: string
  required?: boolean
  id?: string
  disabled?: boolean
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  multiple = false,
  placeholder = 'Pesquisar e selecionar...',
  required: _required = false,
  id,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [panelStyle, setPanelStyle] = useState<React.CSSProperties>({})

  const selected = multiple
    ? (Array.isArray(value) ? value : [])
    : (value ?? '')

  const filteredOptions = options.filter((opt) =>
    String(opt).toLowerCase().includes(search.toLowerCase().trim())
  )

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return

    const isSm = window.innerWidth >= 640
    if (!isSm) {
      setPanelStyle({})
      return
    }

    const rect = triggerRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const maxDropdownH = 264

    if (spaceBelow >= 150 || spaceBelow >= spaceAbove) {
      setPanelStyle({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        maxHeight: Math.min(maxDropdownH, Math.max(spaceBelow - 8, 150)),
      })
    } else {
      setPanelStyle({
        bottom: window.innerHeight - rect.top + 4,
        left: rect.left,
        width: rect.width,
        maxHeight: Math.min(maxDropdownH, Math.max(spaceAbove - 8, 150)),
      })
    }
  }, [])

  useEffect(() => {
    if (!open) return
    updatePosition()
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
    return () => {
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [open, updatePosition])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (option: string) => {
    if (multiple) {
      const current = Array.isArray(value) ? value : []
      const next = current.includes(option)
        ? current.filter((v) => v !== option)
        : [...current, option]
      onChange(next)
    } else {
      onChange(option)
      setOpen(false)
      setSearch('')
    }
  }

  const displayLabel = multiple
    ? Array.isArray(selected) && selected.length > 0
      ? `${selected.length} selecionado(s)`
      : placeholder
    : selected
      ? String(selected)
      : placeholder

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        id={id}
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        className={`${inputBaseClass} flex items-center justify-between gap-2 text-left cursor-pointer disabled:cursor-not-allowed disabled:opacity-50`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={placeholder}
      >
        <span className={selected ? 'text-japhub-text' : 'text-japhub-gray-medium'}>
          {displayLabel}
        </span>
        <ChevronDown
          className={`w-5 h-5 shrink-0 text-japhub-gray-medium transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/30 sm:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            className="fixed inset-x-3 bottom-3 top-auto z-50 max-h-[70vh] rounded-xl border-2 border-japhub-gray-medium bg-white shadow-xl flex flex-col overflow-hidden sm:inset-auto sm:rounded-lg"
            style={panelStyle}
            role="listbox"
          >
            <div className="p-2 border-b border-japhub-gray-light bg-neutral-50 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-japhub-gray-medium" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Pesquisar..."
                  className="w-full pl-9 pr-3 py-2.5 sm:py-2 text-base sm:text-sm border border-japhub-gray-medium rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/25 focus:border-japhub-gray-dark"
                  style={{ fontSize: '16px' }}
                  autoFocus
                  onKeyDown={(e) => e.stopPropagation()}
                />
              </div>
            </div>
            <div className="overflow-y-auto overscroll-contain flex-1 min-h-0">
              {filteredOptions.length === 0 ? (
                <div className={clsx('px-4 py-3', DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                  Nenhuma opção encontrada
                </div>
              ) : (
                filteredOptions.map((option, idx) => {
                  const isSelected = multiple
                    ? Array.isArray(selected) && selected.includes(option)
                    : selected === option
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(option)}
                      className={clsx(
                        DesignTokens.typography.label,
                        'w-full touch-manipulation px-4 py-3.5 text-left transition-colors sm:py-3',
                        isSelected
                          ? 'bg-japhub-gray-light font-medium text-japhub-text'
                          : 'text-japhub-text hover:bg-neutral-100 active:bg-neutral-200',
                      )}
                    >
                      {option}
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
