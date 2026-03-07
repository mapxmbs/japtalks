import React, { useState } from 'react'
import { Search, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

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
  const [isFocused, setIsFocused] = useState(false)

  const handleClear = () => {
    onChange('')
    onClear?.()
  }

  return (
    <motion.div 
      className={`relative ${className}`}
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Ícone de busca */}
      <motion.div 
        className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10"
        animate={{ 
          scale: isFocused ? 1.1 : 1,
        }}
        transition={{ duration: 0.2 }}
      >
        <Search 
          className="h-5 w-5" 
          style={{ color: isFocused ? '#3B82F6' : '#9CA3AF' }}
        />
      </motion.div>

      {/* Input */}
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="
          block w-full pl-11 pr-11 py-3
          border-2
          rounded-xl text-sm font-medium
          bg-white
          text-japhub-black
          focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-500
          hover:border-gray-400 hover:shadow-md
          transition-all duration-300
          shadow-sm focus:shadow-lg
          placeholder:text-gray-400
        "
        style={{ 
          borderColor: isFocused ? '#3B82F6' : '#D1D5DB',
          boxShadow: isFocused 
            ? '0 0 0 3px rgba(59, 130, 246, 0.1), 0 4px 6px -1px rgba(0, 0, 0, 0.1)' 
            : '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
        }}
      />

      {/* Botão limpar (condicional) */}
      <AnimatePresence>
        {value && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            onClick={handleClear}
            className="
              absolute inset-y-0 right-0 pr-3 
              flex items-center 
              hover:bg-japhub-gray-light
              rounded-lg
              transition-all duration-200
              z-10
            "
            style={{ color: '#6B7280' }}
            aria-label="Limpar busca"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <X className="h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  )
}


