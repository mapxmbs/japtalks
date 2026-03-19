import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Search } from 'lucide-react'

const inputBaseClass =
  'w-full px-4 py-3 text-base font-sans rounded-lg outline-none transition-all duration-200 bg-neutral-50 border-2 border-japhub-gray-medium placeholder:text-japhub-gray-medium text-japhub-text focus:bg-white focus:border-japhub-gray-dark focus:ring-2 focus:ring-japhub-gray-dark/25'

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

  const selected = multiple
    ? (Array.isArray(value) ? value : [])
    : (value ?? '')

  const filteredOptions = options.filter((opt) =>
    String(opt).toLowerCase().includes(search.toLowerCase().trim())
  )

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
            className="fixed inset-x-3 bottom-3 top-auto z-50 max-h-[70vh] rounded-xl border-2 border-japhub-gray-medium bg-white shadow-xl overflow-hidden sm:absolute sm:inset-auto sm:mt-1 sm:w-full sm:rounded-lg sm:max-h-64 sm:bottom-auto"
            role="listbox"
          >
            <div className="p-2 border-b border-japhub-gray-light bg-neutral-50">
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
            <div className="overflow-y-auto overscroll-contain" style={{ maxHeight: 'calc(70vh - 56px)' }}>
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-3 text-sm text-japhub-gray-medium">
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
                      className={`w-full px-4 py-3.5 sm:py-3 text-left text-sm transition-colors touch-manipulation ${
                        isSelected
                          ? 'bg-japhub-gray-light text-japhub-text font-medium'
                          : 'hover:bg-neutral-100 active:bg-neutral-200 text-japhub-text'
                      }`}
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
