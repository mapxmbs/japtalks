import React, { useState } from 'react'
import { Search, X } from 'lucide-react'

interface SearchBarProps {
  searchTerm: string
  onSearchChange: (term: string) => void
  placeholder?: string
}

export const SearchBar: React.FC<SearchBarProps> = ({
  searchTerm,
  onSearchChange,
  placeholder = "Buscar formulários..."
}) => {
  const [isFocused, setIsFocused] = useState(false)

  return (
    <div className="relative group">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Search className={`h-4 w-4 sm:h-5 sm:w-5 transition-colors duration-200 ${
          isFocused ? 'text-primary-500' : 'text-gray-400'
        }`} />
      </div>
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        className="block w-full pl-10 pr-10 py-3 sm:py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-base sm:text-sm transition-all duration-200 hover:border-gray-400 group-hover:shadow-sm touch-manipulation"
        style={{ fontSize: '16px' }} // Previne zoom no iOS
      />
      {searchTerm && (
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
          <button
            onClick={() => onSearchChange('')}
            className="text-gray-400 hover:text-gray-600 transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation p-1"
          >
            <X className="h-4 w-4 sm:h-4 sm:w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
