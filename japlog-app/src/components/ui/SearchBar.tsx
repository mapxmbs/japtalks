import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onClear?: () => void;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Buscar...',
  onClear,
  className = '',
}) => {
  const [isFocused, setIsFocused] = useState(false);

  const handleClear = () => {
    onChange('');
    onClear?.();
  };

  return (
    <motion.div
      className={`relative ${className}`}
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10"
        animate={{ scale: isFocused ? 1.1 : 1 }}
        transition={{ duration: 0.2 }}
      >
        <Search
          className="h-5 w-5"
          style={{ color: isFocused ? '#3E3F40' : '#9CA3AF' }}
        />
      </motion.div>

      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="block w-full pl-11 pr-11 py-3 border-2 rounded-xl text-sm font-medium bg-white text-japhub-black focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark hover:border-gray-400 hover:shadow-md transition-all duration-300 shadow-sm focus:shadow-lg placeholder:text-gray-400"
        style={{
          borderColor: isFocused ? '#3E3F40' : '#D1D5DB',
          boxShadow: isFocused
            ? '0 0 0 3px rgba(62, 63, 64, 0.15), 0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            : '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        }}
      />

      <AnimatePresence>
        {value && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center hover:bg-japhub-gray-light rounded-lg transition-all duration-200 z-10"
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
  );
};
