import React, { useState, useEffect } from 'react';
import { applyMask, getMaskMaxLength, getMaskPlaceholder, MaskType } from '../../utils/masks';

interface MaskedInputProps {
  value: string;
  onChange: (value: string) => void;
  maskType: MaskType;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
}

export const MaskedInput: React.FC<MaskedInputProps> = ({
  value,
  onChange,
  maskType,
  placeholder,
  className = 'input',
  disabled = false,
  required = false
}) => {
  const [displayValue, setDisplayValue] = useState('');

  // Atualizar valor exibido quando o valor prop mudar
  useEffect(() => {
    if (value) {
      setDisplayValue(applyMask(value, maskType));
    } else {
      setDisplayValue('');
    }
  }, [value, maskType]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    const maskedValue = applyMask(inputValue, maskType);
    
    setDisplayValue(maskedValue);
    
    // Retorna o valor sem máscara para o formulário
    onChange(maskedValue);
  };

  return (
    <input
      type="text"
      value={displayValue}
      onChange={handleChange}
      placeholder={placeholder || getMaskPlaceholder(maskType)}
      maxLength={getMaskMaxLength(maskType)}
      className={className}
      disabled={disabled}
      required={required}
    />
  );
};

