import React from 'react'
import { Search, X } from 'lucide-react'

interface SearchBarProps {
  /** Valor atual da busca */
  value: string
  /** Callback chamado quando o valor muda */
  onChange: (value: string) => void
  /** Texto do placeholder */
  placeholder?: string
  /** Callback chamado ao limpar a busca */
  onClear?: () => void
  /** Classe CSS adicional */
  className?: string
}

/**
 * SearchBar - Barra de busca do Design System JapHub.
 * Padding à esquerda (input-with-icon-left) evita conflito da lupa com o texto.
 */
export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Buscar...',
  onClear,
  className = '',
}) => {
  const handleClear = () => {
    onChange('')
    onClear?.()
  }

  return (
    <div className={`relative ${className}`}>
      <Search
        className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-japhub-gray-medium pointer-events-none z-10"
        strokeWidth={2}
        aria-hidden
      />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input input-with-icon-left block w-full pr-11 py-3 rounded-xl text-sm font-medium border-2 border-gray-200 focus:border-japhub-gray-dark focus:ring-2 focus:ring-japhub-gray-dark/20"
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-japhub-gray-medium hover:text-japhub-gray-dark hover:bg-japhub-gray-light rounded-lg transition-colors z-10"
          aria-label="Limpar busca"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}


