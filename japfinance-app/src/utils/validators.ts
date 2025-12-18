/**
 * Validadores de dados e utilitários de validação
 */

/**
 * Valida um CNPJ incluindo os dígitos verificadores
 * @param cnpj - CNPJ com ou sem formatação
 * @returns true se o CNPJ é válido, false caso contrário
 */
export const validateCNPJ = (cnpj: string): boolean => {
  if (!cnpj) return false;

  // Remove caracteres não numéricos
  const digits = cnpj.replace(/\D/g, '');

  // CNPJ deve ter 14 dígitos
  if (digits.length !== 14) return false;

  // Verifica se todos os dígitos são iguais (inválido)
  if (/^(\d)\1+$/.test(digits)) return false;

  // Calcula o primeiro dígito verificador
  let sum = 0;
  let weight = 5;
  
  for (let i = 0; i < 12; i++) {
    sum += parseInt(digits.charAt(i)) * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  
  let digit = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  
  if (parseInt(digits.charAt(12)) !== digit) return false;

  // Calcula o segundo dígito verificador
  sum = 0;
  weight = 6;
  
  for (let i = 0; i < 13; i++) {
    sum += parseInt(digits.charAt(i)) * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  
  digit = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  
  return parseInt(digits.charAt(13)) === digit;
};

/**
 * Aplica máscara de CNPJ no formato 00.000.000/0000-00
 * @param value - Valor para aplicar a máscara
 * @returns Valor com máscara aplicada
 */
export const applyCnpjMask = (value: string): string => {
  // Remove tudo que não é dígito
  const digits = value.replace(/\D/g, '');
  
  // Limita a 14 dígitos
  const limitedDigits = digits.slice(0, 14);
  
  // Aplica a máscara: 00.000.000/0000-00
  if (limitedDigits.length <= 2) {
    return limitedDigits;
  } else if (limitedDigits.length <= 5) {
    return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2)}`;
  } else if (limitedDigits.length <= 8) {
    return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5)}`;
  } else if (limitedDigits.length <= 12) {
    return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5, 8)}/${limitedDigits.slice(8)}`;
  } else {
    return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5, 8)}/${limitedDigits.slice(8, 12)}-${limitedDigits.slice(12, 14)}`;
  }
};

/**
 * Função de debounce genérica
 * @param func - Função a ser debounced
 * @param delay - Tempo de espera em ms
 * @returns Função debounced
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let timeoutId: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

/**
 * Verifica se um formulário tem alterações não salvas
 * @param dirtyFields - Campos modificados do react-hook-form
 * @returns true se há alterações não salvas
 */
export const hasUnsavedChanges = (dirtyFields: Record<string, any>): boolean => {
  return Object.keys(dirtyFields).length > 0;
};

