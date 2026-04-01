import React, { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

interface AutocompleteOption {
  id: string;
  label: string;
  value: string;
  [key: string]: any;
}

interface AutocompleteProps {
  options: AutocompleteOption[];
  value?: string;
  onChange: (value: string) => void;
  onSelect?: (option: AutocompleteOption | null) => void;
  onFocus?: () => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  required?: boolean;
  displayValue?: (option: AutocompleteOption) => string;
  filterOptions?: (options: AutocompleteOption[], searchTerm: string) => AutocompleteOption[];
}

export const Autocomplete: React.FC<AutocompleteProps> = ({
  options,
  value = '',
  onChange,
  onSelect,
  onFocus,
  placeholder = 'Digite para buscar...',
  className = '',
  disabled = false,
  loading = false,
  required = false,
  displayValue = (option: AutocompleteOption) => option.label,
  filterOptions,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value);
  const [selectedOption, setSelectedOption] = useState<AutocompleteOption | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sincronizar valor externo, mas só se não estiver digitando
  useEffect(() => {
    if (!isTyping) {
      setSearchTerm(value);
      const option = options.find((opt) => opt.value === value || opt.id === value);
      if (option) {
        setSelectedOption(option);
      } else if (!value) {
        // Só limpa se o valor externo estiver vazio
        setSelectedOption(null);
      }
    }
  }, [value, options, isTyping]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      // Limpar timeout ao desmontar
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const filteredOptions = filterOptions
    ? filterOptions(options, searchTerm)
    : options.filter((option) =>
        displayValue(option).toLowerCase().includes(searchTerm.toLowerCase())
      );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    console.log('⌨️ Autocomplete input change:', newValue);
    setIsTyping(true);
    setSearchTerm(newValue);
    onChange(newValue);
    setIsOpen(true);
    
    // Limpar timeout anterior
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Resetar isTyping após 500ms de inatividade
    typingTimeoutRef.current = setTimeout(() => {
      console.log('⏰ isTyping resetado');
      setIsTyping(false);
    }, 500);
    
    // Não limpa a selectedOption se o usuário está apenas editando
    if (onSelect && !newValue) {
      onSelect(null);
    }
  };

  const handleSelectOption = (option: AutocompleteOption) => {
    setIsTyping(false);
    setSelectedOption(option);
    setSearchTerm(displayValue(option));
    onChange(option.value);
    setIsOpen(false);
    if (onSelect) {
      onSelect(option);
    }
  };

  const handleClear = () => {
    setIsTyping(false);
    setSelectedOption(null);
    setSearchTerm('');
    onChange('');
    setIsOpen(false);
    if (onSelect) {
      onSelect(null);
    }
  };

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => {
            setIsOpen(true);
            if (onFocus) {
              onFocus();
            }
          }}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          className={`w-full pl-10 pr-10 py-2 border border-neutral-200 bg-white rounded-xl text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 ${
            disabled ? 'bg-zinc-50 cursor-not-allowed' : ''
          }`}
        />
        {searchTerm && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {loading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-info-600"></div>
          </div>
        )}
      </div>

      {isOpen && !disabled && filteredOptions.length > 0 && (
        <div
          className={clsx(
            'absolute w-full mt-1 bg-white border border-neutral-200 rounded-xl shadow-lg max-h-60 overflow-auto',
            DesignTokens.layer.dropdown,
          )}
        >
          {filteredOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => handleSelectOption(option)}
              className="w-full px-4 py-2 text-left text-sm text-japhub-text hover:bg-info-50 transition-colors first:rounded-t-xl last:rounded-b-xl"
            >
              {displayValue(option)}
            </button>
          ))}
        </div>
      )}

      {isOpen && !disabled && searchTerm && filteredOptions.length === 0 && !loading && (
        <div
          className={clsx(
            'absolute w-full mt-1 bg-white border border-neutral-200 rounded-xl shadow-lg p-4 text-sm text-zinc-500 text-center',
            DesignTokens.layer.dropdown,
          )}
        >
          Nenhum resultado encontrado
        </div>
      )}
    </div>
  );
};

