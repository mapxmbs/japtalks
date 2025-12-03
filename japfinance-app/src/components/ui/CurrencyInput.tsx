import { useState, useEffect, useRef } from 'react';

interface CurrencyInputProps {
  value?: number;
  onChange?: (value: number | undefined) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  min?: number;
  max?: number;
  disabled?: boolean;
}

export const CurrencyInput = ({
  value,
  onChange,
  placeholder = '0,00',
  className = '',
  required = false,
  min,
  max,
  disabled = false,
}: CurrencyInputProps) => {
  const [displayValue, setDisplayValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Formatar número para moeda brasileira
  const formatCurrency = (num: number | undefined): string => {
    if (num === undefined || num === null || isNaN(num)) return '';
    return num.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Converter string formatada para número
  const parseCurrency = (str: string): number | undefined => {
    if (!str || str.trim() === '') return undefined;
    
    // Remove tudo exceto números e vírgula/ponto
    const cleaned = str.replace(/[^\d,.-]/g, '');
    
    // Substitui vírgula por ponto para parsing
    const normalized = cleaned.replace(',', '.');
    
    const parsed = parseFloat(normalized);
    if (isNaN(parsed)) return undefined;
    
    return parsed;
  };

  // Atualizar display quando value externo mudar (apenas se não estiver focado)
  useEffect(() => {
    if (!isFocused) {
      if (value !== undefined && value !== null) {
        const formatted = formatCurrency(value);
        setDisplayValue(formatted);
      } else {
        setDisplayValue('');
      }
    }
  }, [value, isFocused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    
    // Se o campo está vazio, limpar
    if (inputValue === '') {
      setDisplayValue('');
      onChange?.(undefined);
      return;
    }

    // Remover tudo exceto números, vírgula e ponto
    let cleaned = inputValue.replace(/[^\d,.]/g, '');
    
    // Se não há números, limpar
    if (cleaned === '' || cleaned === ',' || cleaned === '.') {
      setDisplayValue('');
      onChange?.(undefined);
      return;
    }

    // Normalizar: usar vírgula como separador decimal
    cleaned = cleaned.replace(/\./g, ',');
    
    // Se há múltiplas vírgulas, manter apenas a última
    const commaCount = (cleaned.match(/,/g) || []).length;
    if (commaCount > 1) {
      const lastCommaIndex = cleaned.lastIndexOf(',');
      cleaned = cleaned.substring(0, lastCommaIndex).replace(/,/g, '') + cleaned.substring(lastCommaIndex);
    }

    // Limitar decimais a 2 dígitos após a vírgula
    if (cleaned.includes(',')) {
      const parts = cleaned.split(',');
      if (parts[1] && parts[1].length > 2) {
        cleaned = parts[0] + ',' + parts[1].substring(0, 2);
      }
    }

    // Durante a digitação, apenas mostrar o que o usuário digitou (sem formatação)
    setDisplayValue(cleaned);

    // Parsear o valor para notificar onChange
    const hasDecimalSeparator = cleaned.includes(',');
    let numericValue: number;
    
    if (hasDecimalSeparator) {
      const normalized = cleaned.replace(',', '.');
      numericValue = parseFloat(normalized) || 0;
    } else {
      numericValue = parseFloat(cleaned) || 0;
    }
    
    if (numericValue !== undefined && !isNaN(numericValue) && numericValue >= 0) {
      // Validar min/max
      let finalValue = numericValue;
      if (min !== undefined && finalValue < min) {
        finalValue = min;
      }
      if (max !== undefined && finalValue > max) {
        finalValue = max;
      }
      
      // Notificar mudança com valor numérico
      onChange?.(finalValue);
    } else {
      onChange?.(undefined);
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    // Quando focar, mostrar o valor sem formatação completa para facilitar edição
    if (value !== undefined && value !== null && value !== 0) {
      // Mostrar apenas números e vírgula, sem separadores de milhar
      const str = value.toString().replace('.', ',');
      setDisplayValue(str);
    } else {
      // Se for 0 ou vazio, limpar para facilitar digitação
      setDisplayValue('');
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    // Ao perder o foco, garantir formatação completa
    const parsed = parseCurrency(displayValue);
    if (parsed !== undefined) {
      const formatted = formatCurrency(parsed);
      setDisplayValue(formatted);
      onChange?.(parsed);
    } else if (displayValue.trim() !== '') {
      // Se há algo digitado mas não parseou, tentar formatar
      const parsed = parseCurrency(displayValue);
      if (parsed !== undefined) {
        const formatted = formatCurrency(parsed);
        setDisplayValue(formatted);
        onChange?.(parsed);
      } else {
        // Se ainda não parseou, limpar
        setDisplayValue('');
        onChange?.(undefined);
      }
    } else {
      // Se está vazio, garantir que está limpo
      setDisplayValue('');
      onChange?.(undefined);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Permitir navegação e edição
    const allowedKeys = [
      'Backspace',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'Tab',
      'Enter',
      'Home',
      'End',
    ];

    if (allowedKeys.includes(e.key)) {
      return;
    }

    // Permitir Ctrl/Cmd + A, C, V, X
    if ((e.ctrlKey || e.metaKey) && ['a', 'c', 'v', 'x'].includes(e.key.toLowerCase())) {
      return;
    }

    // Permitir números, vírgula, ponto e hífen (para negativos)
    if (/[\d,.\-]/.test(e.key)) {
      return;
    }

    // Bloquear outros caracteres
    e.preventDefault();
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      placeholder={placeholder}
      className={className}
      required={required}
      disabled={disabled}
    />
  );
};

