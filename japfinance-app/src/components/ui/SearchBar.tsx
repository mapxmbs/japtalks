import { Search, X, Clock, HelpCircle, Hash, Building2 } from 'lucide-react';
import { ChangeEvent, useState, useEffect, useRef, useMemo } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { SearchHelp } from './SearchHelp';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onClear?: () => void;
  className?: string;
  recentSearches?: string[];
  onSearchSelect?: (search: string) => void;
  resultCount?: number;
  showHelp?: boolean;
  onHelpClick?: () => void;
  isLoading?: boolean;
}

// Placeholders rotativos informativos
const PLACEHOLDERS = [
  'Buscar por ID, fornecedor, CNPJ, item, categoria, beneficiário...',
  'Buscar por nome do fornecedor, documento, descrição...',
  'Digite UUID completo para busca exata por ID',
  'CNPJ aceita formatação: 12.345.678/0001-90 ou 12345678000190',
];

// Função para detectar tipo de busca
const detectSearchType = (value: string): 'uuid' | 'cnpj' | 'text' => {
  const trimmed = value.trim();
  
  // UUID: formato xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(trimmed)) {
    return 'uuid';
  }
  
  // CNPJ: apenas números ou com formatação
  const normalized = trimmed.replace(/[.\-\/]/g, '');
  if (/^\d{14}$/.test(normalized)) {
    return 'cnpj';
  }
  
  return 'text';
};

export const SearchBar = ({
  value,
  onChange,
  placeholder,
  onClear,
  className = '',
  recentSearches = [],
  onSearchSelect,
  resultCount,
  showHelp = true,
  onHelpClick,
  isLoading = false,
}: SearchBarProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [currentPlaceholderIndex, setCurrentPlaceholderIndex] = useState(0);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Placeholder dinâmico
  const dynamicPlaceholder = useMemo(() => {
    if (placeholder) return placeholder;
    
    // Rotacionar placeholders quando não há valor
    if (!value && isFocused) {
      return PLACEHOLDERS[currentPlaceholderIndex];
    }
    
    return PLACEHOLDERS[0];
  }, [placeholder, value, isFocused, currentPlaceholderIndex]);
  
  // Detectar tipo de busca para mostrar dica contextual
  const searchType = useMemo(() => {
    if (!value.trim()) return null;
    return detectSearchType(value);
  }, [value]);
  
  // Rotacionar placeholders quando focado
  useEffect(() => {
    if (!isFocused || value) return;
    
    const interval = setInterval(() => {
      setCurrentPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDERS.length);
    }, 3000);
    
    return () => clearInterval(interval);
  }, [isFocused, value]);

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
  
  // Ícone baseado no tipo de busca
  const getSearchIcon = () => {
    if (searchType === 'uuid') return <Hash className="h-3.5 w-3.5 text-blue-500" />;
    if (searchType === 'cnpj') return <Building2 className="h-3.5 w-3.5 text-green-500" />;
    return <Search className="h-3.5 w-3.5 text-japhub-gray-medium" />;
  };
  
  // Dica contextual baseada no tipo
  const getContextualHint = () => {
    if (!value.trim() || !isFocused) return null;
    
    switch (searchType) {
      case 'uuid':
        return <span className="text-[10px] text-blue-600">Buscando por ID exato...</span>;
      case 'cnpj':
        return <span className="text-[10px] text-green-600">Buscando por CNPJ...</span>;
      default:
        return <span className="text-[10px] text-japhub-gray-medium">Buscando em múltiplos campos...</span>;
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5">
        {getSearchIcon()}
      </div>

      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={dynamicPlaceholder}
        disabled={isLoading}
        className="w-full rounded-xl border border-zinc-200 bg-white py-1.5 pl-8 pr-10 text-xs text-japhub-text shadow-card transition-all duration-200 focus:border-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label={dynamicPlaceholder}
        aria-expanded={showSuggestions}
        aria-haspopup="listbox"
        aria-autocomplete="list"
        role="combobox"
        aria-busy={isLoading}
      />

      <div className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2">
        {/* Dica contextual */}
        {getContextualHint() && (
          <span className="hidden sm:inline-block mr-1">
            {getContextualHint()}
          </span>
        )}
        
        {/* Indicador de loading */}
        {isLoading && (
          <div className="animate-spin rounded-full h-3 w-3 border-2 border-japhub-gray-medium border-t-transparent" />
        )}
        
        {/* Contador de resultados */}
        {resultCount !== undefined && value && !isLoading && (
          <span className="text-[10px] text-japhub-gray-medium px-1.5 py-0.5 rounded bg-neutral-100 font-medium">
            {resultCount}
          </span>
        )}
        
        {/* Botão de ajuda */}
        {showHelp && !value && isFocused && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onHelpClick) {
                onHelpClick();
              } else {
                setShowHelpModal(true);
              }
            }}
            className="text-japhub-gray-medium transition-colors duration-200 hover:text-japhub-text"
            aria-label="Ajuda sobre busca"
            title="Ajuda sobre busca"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        )}
        
        {/* Botão de limpar */}
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="text-japhub-gray-medium transition-colors duration-200 hover:text-japhub-text"
            aria-label="Limpar busca"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown de sugestões */}
      {showSuggestions && (
        <div
          className={clsx(
            'absolute w-full mt-1 max-h-60 overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-card-hover',
            DesignTokens.layer.dropdown,
          )}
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
              className={`w-full px-3 py-2 text-left text-xs flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 ${
                highlightedIndex === index
                  ? 'bg-japhub-gray-light text-japhub-text'
                  : 'text-japhub-text hover:bg-neutral-50'
              }`}
            >
              <Clock className="h-3 w-3 text-japhub-gray-medium shrink-0" aria-hidden="true" />
              <span className="truncate flex-1">{search}</span>
            </button>
          ))}
        </div>
      )}
      
      {/* Modal de ajuda */}
      {showHelp && <SearchHelp isOpen={showHelpModal} onClose={() => setShowHelpModal(false)} />}
    </div>
  );
};


