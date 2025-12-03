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
 * SearchBar - Componente de barra de busca do Design System JapHub
 * 
 * Barra de busca com ícone de pesquisa e botão para limpar
 * Cores: fundo branco, borda cinza médio, texto preto
 * Estados: focus (anel azul), hover
 * 
 * @example
 * ```tsx
 * <SearchBar
 *   value={searchTerm}
 *   onChange={setSearchTerm}
 *   placeholder="Buscar formulários..."
 * />
 * ```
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
      {/* Ícone de busca */}
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Search className="h-5 w-5" style={{ color: '#827F7F' }} />
      </div>

      {/* Input */}
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="
          block w-full pl-10 pr-10 py-3 
          border
          rounded-lg text-sm 
          bg-white
          text-black
          focus:outline-none focus:ring-2 focus:border-blue-500
          transition-all duration-200
        "
        style={{ 
          borderColor: '#827F7F50',
          color: '#000000'
        }}
      />

      {/* Botão limpar (condicional) */}
      {value && (
        <button
          onClick={handleClear}
          className="
            absolute inset-y-0 right-0 pr-3 
            flex items-center 
            hover:text-black
            transition-colors duration-200
          "
          style={{ color: '#827F7F' }}
          aria-label="Limpar busca"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}


