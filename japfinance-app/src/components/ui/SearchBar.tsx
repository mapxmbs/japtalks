import { Search, X, Clock, ArrowUp } from 'lucide-react';
import { ChangeEvent, useState, useEffect, useRef } from 'react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onClear?: () => void;
  className?: string;
  recentSearches?: string[];
  onSearchSelect?: (search: string) => void;
  resultCount?: number;
}

export const SearchBar = ({
  value,
  onChange,
  placeholder = 'Buscar...',
  onClear,
  className = '',
  recentSearches = [],
  onSearchSelect,
  resultCount,
}: SearchBarProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
    setHighlightedIndex(-1);
  };

  const handleClear = () => {
    onChange('');
    onClear?.();
    inputRef.current?.focus();
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleBlur = (e: React.FocusEvent) => {
    // Delay para permitir clique nos itens do dropdown
    setTimeout(() => {
      if (!containerRef.current?.contains(document.activeElement)) {
        setIsFocused(false);
        setHighlightedIndex(-1);
      }
    }, 200);
  };

  const handleSuggestionClick = (search: string) => {
    onChange(search);
    onSearchSelect?.(search);
    setIsFocused(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isFocused || recentSearches.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < recentSearches.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      handleSuggestionClick(recentSearches[highlightedIndex]);
    } else if (e.key === 'Escape') {
      setIsFocused(false);
      setHighlightedIndex(-1);
    }
  };

  const showSuggestions = isFocused && recentSearches.length > 0 && !value;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5">
        <Search className="h-3.5 w-3.5 text-japhub-gray-medium" />
      </div>

      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full rounded-lg border border-neutral-200 bg-white py-1.5 pl-8 pr-10 text-xs text-japhub-black shadow-sm transition-all duration-200 focus:border-japhub-gray-medium focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-1"
        aria-label={placeholder}
        aria-expanded={showSuggestions}
        aria-haspopup="listbox"
        aria-autocomplete="list"
        role="combobox"
      />

      <div className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2">
        {resultCount !== undefined && value && (
          <span className="text-[10px] text-japhub-gray-medium px-1.5 py-0.5 rounded bg-neutral-100">
            {resultCount}
          </span>
        )}
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="text-japhub-gray-medium transition-colors duration-200 hover:text-japhub-black"
            aria-label="Limpar busca"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown de sugestões */}
      {showSuggestions && (
        <div 
          className="absolute z-50 w-full mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
          role="listbox"
          aria-label="Buscas recentes"
        >
          <div className="px-3 py-2 text-[10px] font-semibold text-japhub-gray-medium uppercase tracking-wide bg-japhub-gray-light border-b border-neutral-100">
            Buscas recentes
          </div>
          {recentSearches.slice(0, 5).map((search, index) => (
            <button
              key={index}
              type="button"
              onClick={() => handleSuggestionClick(search)}
              onMouseEnter={() => setHighlightedIndex(index)}
              role="option"
              aria-selected={highlightedIndex === index}
              className={`w-full px-3 py-2 text-left text-xs flex items-center gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-inset ${
                highlightedIndex === index
                  ? 'bg-japhub-gray-light text-japhub-black'
                  : 'text-japhub-gray-dark hover:bg-neutral-50'
              }`}
            >
              <Clock className="h-3 w-3 text-japhub-gray-medium shrink-0" aria-hidden="true" />
              <span className="truncate flex-1">{search}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};


