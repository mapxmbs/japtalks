/**
 * Barra de busca em tempo real
 * Debounce para performance
 * Sugestões de formulários
 * Histórico de buscas
 * Filtros rápidos (hoje, semana, mês)
 */

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Search, X, Clock, Filter, Calendar, TrendingUp } from 'lucide-react'

interface SearchSuggestion {
  id: string
  type: 'form' | 'date' | 'status' | 'recent'
  label: string
  value: string
  icon?: React.ReactNode
}

interface SearchBarProps {
  value: string
  onChange: (query: string) => void
  onClear: () => void
  placeholder?: string
  suggestions?: SearchSuggestion[]
  recentSearches?: string[]
  quickFilters?: Array<{
    label: string
    value: string
    icon?: React.ReactNode
  }>
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showQuickFilters?: boolean
  showRecentSearches?: boolean
  debounceMs?: number
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  onClear,
  placeholder = 'Buscar submissões...',
  suggestions = [],
  recentSearches = [],
  quickFilters = [],
  className = '',
  size = 'md',
  showQuickFilters = true,
  showRecentSearches = true,
  debounceMs = 300
}) => {
  const [isFocused, setIsFocused] = useState(false)
  const [showSuggestionsList, setShowSuggestionsList] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const [internalValue, setInternalValue] = useState(value)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<NodeJS.Timeout>()

  const sizeClasses = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-5 py-3 text-lg'
  }

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  }

  // Debounce para onChange
  const debouncedOnChange = useCallback((query: string) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    debounceRef.current = setTimeout(() => {
      onChange(query)
    }, debounceMs)
  }, [onChange, debounceMs])

  // Atualizar valor interno quando prop muda
  useEffect(() => {
    setInternalValue(value)
  }, [value])

  // Limpar debounce no unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setInternalValue(newValue)
    debouncedOnChange(newValue)
    setHighlightedIndex(-1)
  }

  const handleInputFocus = () => {
    setIsFocused(true)
    setShowSuggestionsList(true)
  }

  const handleInputBlur = () => {
    // Delay para permitir cliques em sugestões
    setTimeout(() => {
      setIsFocused(false)
      setShowSuggestionsList(false)
      setHighlightedIndex(-1)
    }, 150)
  }

  const handleClear = () => {
    setInternalValue('')
    onChange('')
    onClear()
    inputRef.current?.focus()
  }

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    setInternalValue(suggestion.value)
    onChange(suggestion.value)
    setShowSuggestionsList(false)
    inputRef.current?.focus()
  }

  // Removido - não usado

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestionsList) return

    const allSuggestions = [
      ...suggestions,
      ...(showRecentSearches ? recentSearches.map(search => ({
        id: `recent-${search}`,
        type: 'recent' as const,
        label: search,
        value: search,
        icon: <Clock className={iconSizes[size]} />
      })) : []),
      ...(showQuickFilters ? quickFilters.map(filter => ({
        id: `quick-${filter.value}`,
        type: 'date' as const,
        label: filter.label,
        value: filter.value,
        icon: filter.icon
      })) : [])
    ]

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setHighlightedIndex(prev => 
          prev < allSuggestions.length - 1 ? prev + 1 : 0
        )
        break
      case 'ArrowUp':
        e.preventDefault()
        setHighlightedIndex(prev => 
          prev > 0 ? prev - 1 : allSuggestions.length - 1
        )
        break
      case 'Enter':
        e.preventDefault()
        if (highlightedIndex >= 0 && highlightedIndex < allSuggestions.length) {
          handleSuggestionClick(allSuggestions[highlightedIndex])
        }
        break
      case 'Escape':
        setShowSuggestionsList(false)
        setHighlightedIndex(-1)
        inputRef.current?.blur()
        break
    }
  }

  const getFilteredSuggestions = () => {
    if (!internalValue.trim()) {
      return suggestions.slice(0, 5)
    }
    
    return suggestions.filter(suggestion =>
      suggestion.label.toLowerCase().includes(internalValue.toLowerCase()) ||
      suggestion.value.toLowerCase().includes(internalValue.toLowerCase())
    ).slice(0, 5)
  }

  const getQuickFilters = (): SearchSuggestion[] => {
    const today = new Date().toISOString().split('T')[0]
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    return [
      {
        id: 'today',
        type: 'date',
        label: 'Hoje',
        value: `date:${today}`,
        icon: <Calendar className={iconSizes[size]} />
      },
      {
        id: 'week',
        type: 'date',
        label: 'Esta semana',
        value: `date:${weekAgo}`,
        icon: <TrendingUp className={iconSizes[size]} />
      },
      {
        id: 'month',
        type: 'date',
        label: 'Este mês',
        value: `date:${monthAgo}`,
        icon: <Filter className={iconSizes[size]} />
      }
    ]
  }

  const allSuggestions: SearchSuggestion[] = [
    ...getFilteredSuggestions(),
    ...(showRecentSearches && recentSearches.length > 0 ? [{
      id: 'recent-header',
      type: 'recent' as const,
      label: 'Buscas recentes',
      value: '',
      icon: <Clock className={iconSizes[size]} />
    }] : []),
    ...(showRecentSearches ? recentSearches.slice(0, 3).map(search => ({
      id: `recent-${search}`,
      type: 'recent' as const,
      label: search,
      value: search,
      icon: <Clock className={iconSizes[size]} />
    })) : []),
    ...(showQuickFilters ? [{
      id: 'quick-header',
      type: 'date' as const,
      label: 'Filtros rápidos',
      value: '',
      icon: <Filter className={iconSizes[size]} />
    }] : []),
    ...(showQuickFilters ? getQuickFilters() : [])
  ]

  return (
    <div className={`relative ${className}`}>
      {/* Input de busca */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className={`${iconSizes[size]} text-gray-400`} />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={internalValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`
            block w-full pl-10 pr-10 ${sizeClasses[size]}
            border border-gray-300 rounded-lg
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            transition-all duration-200
            ${isFocused ? 'shadow-lg' : 'shadow-sm'}
            touch-manipulation
          `}
          style={{ fontSize: '16px' }} // Previne zoom no iOS
        />
        {internalValue && (
          <button
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className={iconSizes[size]} />
          </button>
        )}
      </div>

      {/* Sugestões */}
      {showSuggestionsList && isFocused && allSuggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-80 overflow-y-auto">
          {allSuggestions.map((suggestion, index) => {
            const isHeader = suggestion.value === ''
            const isHighlighted = index === highlightedIndex

            if (isHeader) {
              return (
                <div
                  key={suggestion.id}
                  className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50 border-b border-gray-100"
                >
                  {suggestion.label}
                </div>
              )
            }

            return (
              <button
                key={suggestion.id}
                onClick={() => handleSuggestionClick(suggestion)}
                className={`
                  w-full px-4 py-3 text-left flex items-center space-x-3
                  transition-colors duration-150
                  ${isHighlighted ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'}
                `}
              >
                {suggestion.icon && (
                  <div className="flex-shrink-0 text-gray-400">
                    {suggestion.icon}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-japhub-text truncate">
                    {suggestion.label}
                  </div>
                  {suggestion.type === 'recent' && (
                    <div className="text-xs text-gray-500">
                      Busca recente
                    </div>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// Hook para gerenciar histórico de buscas
export const useSearchHistory = (key: string = 'submission_search_history') => {
  const [recentSearches, setRecentSearches] = useState<string[]>([])

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved) {
        setRecentSearches(JSON.parse(saved))
      }
    } catch (error) {
      console.warn('Erro ao carregar histórico de buscas:', error)
    }
  }, [key])

  const addSearch = useCallback((query: string) => {
    if (!query.trim()) return

    setRecentSearches(prev => {
      const filtered = prev.filter(search => search !== query)
      const newHistory = [query, ...filtered].slice(0, 10) // Manter apenas 10 buscas
      
      try {
        localStorage.setItem(key, JSON.stringify(newHistory))
      } catch (error) {
        console.warn('Erro ao salvar histórico de buscas:', error)
      }
      
      return newHistory
    })
  }, [key])

  const clearHistory = useCallback(() => {
    setRecentSearches([])
    try {
      localStorage.removeItem(key)
    } catch (error) {
      console.warn('Erro ao limpar histórico de buscas:', error)
    }
  }, [key])

  return {
    recentSearches,
    addSearch,
    clearHistory
  }
}

// Componente compacto para uso em headers
export const SearchBarCompact: React.FC<Omit<SearchBarProps, 'showQuickFilters' | 'showRecentSearches'>> = (props) => (
  <SearchBar
    {...props}
    showQuickFilters={false}
    showRecentSearches={false}
    size="sm"
  />
)

export default SearchBar
