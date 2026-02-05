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
 * Valida um CPF incluindo os dígitos verificadores
 * @param cpf - CPF com ou sem formatação
 * @returns true se o CPF é válido, false caso contrário
 */
export const validateCPF = (cpf: string): boolean => {
  if (!cpf) return false;

  // Remove caracteres não numéricos
  const digits = cpf.replace(/\D/g, '');

  // CPF deve ter 11 dígitos
  if (digits.length !== 11) return false;

  // Verifica se todos os dígitos são iguais (inválido)
  if (/^(\d)\1+$/.test(digits)) return false;

  // Calcula o primeiro dígito verificador
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(digits.charAt(i)) * (10 - i);
  }
  
  let digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  
  if (parseInt(digits.charAt(9)) !== digit) return false;

  // Calcula o segundo dígito verificador
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(digits.charAt(i)) * (11 - i);
  }
  
  digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  
  return parseInt(digits.charAt(10)) === digit;
};

/**
 * Aplica máscara de CPF no formato 000.000.000-00
 * @param value - Valor para aplicar a máscara
 * @returns Valor com máscara aplicada
 */
export const applyCpfMask = (value: string): string => {
  // Remove tudo que não é dígito
  const digits = value.replace(/\D/g, '');
  
  // Limita a 11 dígitos
  const limitedDigits = digits.slice(0, 11);
  
  // Aplica a máscara: 000.000.000-00
  if (limitedDigits.length <= 3) {
    return limitedDigits;
  } else if (limitedDigits.length <= 6) {
    return `${limitedDigits.slice(0, 3)}.${limitedDigits.slice(3)}`;
  } else if (limitedDigits.length <= 9) {
    return `${limitedDigits.slice(0, 3)}.${limitedDigits.slice(3, 6)}.${limitedDigits.slice(6)}`;
  } else {
    return `${limitedDigits.slice(0, 3)}.${limitedDigits.slice(3, 6)}.${limitedDigits.slice(6, 9)}-${limitedDigits.slice(9, 11)}`;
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

/**
 * Valida formato de agência bancária
 * Aceita: 4 dígitos ou formato com hífen (ex: 1234-5)
 * @param agency - Agência bancária
 * @returns true se o formato é válido, false caso contrário
 */
export const validateAgency = (agency: string): boolean => {
  if (!agency) return false;
  
  // Remove espaços
  const cleaned = agency.trim();
  
  // Aceita apenas números e hífen
  if (!/^[\d-]+$/.test(cleaned)) return false;
  
  // Remove hífen para contar dígitos
  const digits = cleaned.replace(/-/g, '');
  
  // Deve ter pelo menos 4 dígitos e no máximo 6 dígitos
  if (digits.length < 4 || digits.length > 6) return false;
  
  // Se tiver hífen, deve ter formato XXXX-X (4 dígitos, hífen, 1 dígito)
  if (cleaned.includes('-')) {
    const parts = cleaned.split('-');
    if (parts.length !== 2) return false;
    if (parts[0].length !== 4 || parts[1].length !== 1) return false;
  }
  
  return true;
};

/**
 * Valida formato de conta bancária
 * Aceita: números, hífen e barra (ex: 12345-6, 12345/6, 123456)
 * @param account - Conta bancária
 * @returns true se o formato é válido, false caso contrário
 */
export const validateAccount = (account: string): boolean => {
  if (!account) return false;
  
  // Remove espaços
  const cleaned = account.trim();
  
  // Aceita apenas números, hífen e barra
  if (!/^[\d/-]+$/.test(cleaned)) return false;
  
  // Remove caracteres especiais para contar dígitos
  const digits = cleaned.replace(/[-\/]/g, '');
  
  // Deve ter pelo menos 5 dígitos e no máximo 12 dígitos
  if (digits.length < 5 || digits.length > 12) return false;
  
  // Se tiver hífen ou barra, deve ter formato válido (números-separador-dígito verificador)
  if (cleaned.includes('-') || cleaned.includes('/')) {
    const separator = cleaned.includes('-') ? '-' : '/';
    const parts = cleaned.split(separator);
    if (parts.length !== 2) return false;
    // Primeira parte deve ter pelo menos 4 dígitos, segunda parte deve ter 1 dígito
    if (parts[0].length < 4 || parts[1].length !== 1) return false;
  }
  
  return true;
};

