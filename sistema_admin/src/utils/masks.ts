/**
 * Funções de máscara para formatação de campos brasileiros
 */

export type MaskType = 'cpf' | 'cnpj' | 'cep' | 'phone' | 'date' | 'time' | 'currency';

/**
 * Remove todos os caracteres não numéricos
 */
export const removeNonNumeric = (value: string): string => {
  return value.replace(/\D/g, '');
};

/**
 * Aplica máscara de CPF: 000.000.000-00
 */
export const maskCPF = (value: string): string => {
  const numbers = removeNonNumeric(value);
  
  if (numbers.length <= 3) return numbers;
  if (numbers.length <= 6) return `${numbers.slice(0, 3)}.${numbers.slice(3)}`;
  if (numbers.length <= 9) return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;
  
  return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`;
};

/**
 * Aplica máscara de CNPJ: 00.000.000/0000-00
 */
export const maskCNPJ = (value: string): string => {
  const numbers = removeNonNumeric(value);
  
  if (numbers.length <= 2) return numbers;
  if (numbers.length <= 5) return `${numbers.slice(0, 2)}.${numbers.slice(2)}`;
  if (numbers.length <= 8) return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5)}`;
  if (numbers.length <= 12) return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8)}`;
  
  return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8, 12)}-${numbers.slice(12, 14)}`;
};

/**
 * Aplica máscara de CEP: 00000-000
 */
export const maskCEP = (value: string): string => {
  const numbers = removeNonNumeric(value);
  
  if (numbers.length <= 5) return numbers;
  
  return `${numbers.slice(0, 5)}-${numbers.slice(5, 8)}`;
};

/**
 * Aplica máscara de telefone: (00) 0000-0000 ou (00) 00000-0000
 */
export const maskPhone = (value: string): string => {
  const numbers = removeNonNumeric(value);
  
  if (numbers.length <= 2) return numbers;
  if (numbers.length <= 6) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  if (numbers.length <= 10) return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
  
  // Celular com 9 dígitos
  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
};

/**
 * Aplica máscara de data: DD/MM/AAAA
 */
export const maskDate = (value: string): string => {
  const numbers = removeNonNumeric(value);
  
  if (numbers.length <= 2) return numbers;
  if (numbers.length <= 4) return `${numbers.slice(0, 2)}/${numbers.slice(2)}`;
  
  return `${numbers.slice(0, 2)}/${numbers.slice(2, 4)}/${numbers.slice(4, 8)}`;
};

/**
 * Aplica máscara de hora: HH:MM
 */
export const maskTime = (value: string): string => {
  const numbers = removeNonNumeric(value);
  
  if (numbers.length <= 2) return numbers;
  
  return `${numbers.slice(0, 2)}:${numbers.slice(2, 4)}`;
};

/**
 * Aplica máscara de moeda brasileira: R$ 0.000,00
 */
export const maskCurrency = (value: string): string => {
  const numbers = removeNonNumeric(value);
  
  if (numbers.length === 0) return '';
  
  const numberValue = parseInt(numbers) / 100;
  
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(numberValue);
};

/**
 * Aplica a máscara apropriada baseada no tipo
 */
export const applyMask = (value: string, maskType: MaskType): string => {
  switch (maskType) {
    case 'cpf':
      return maskCPF(value);
    case 'cnpj':
      return maskCNPJ(value);
    case 'cep':
      return maskCEP(value);
    case 'phone':
      return maskPhone(value);
    case 'date':
      return maskDate(value);
    case 'time':
      return maskTime(value);
    case 'currency':
      return maskCurrency(value);
    default:
      return value;
  }
};

/**
 * Retorna o comprimento máximo para cada tipo de máscara
 */
export const getMaskMaxLength = (maskType: MaskType): number => {
  const lengths: Record<MaskType, number> = {
    cpf: 14,      // 000.000.000-00
    cnpj: 18,     // 00.000.000/0000-00
    cep: 9,       // 00000-000
    phone: 15,    // (00) 00000-0000
    date: 10,     // DD/MM/AAAA
    time: 5,      // HH:MM
    currency: 20  // R$ 0.000.000,00
  };
  
  return lengths[maskType] || 100;
};

/**
 * Retorna o placeholder para cada tipo de máscara
 */
export const getMaskPlaceholder = (maskType: MaskType): string => {
  const placeholders: Record<MaskType, string> = {
    cpf: '000.000.000-00',
    cnpj: '00.000.000/0000-00',
    cep: '00000-000',
    phone: '(00) 00000-0000',
    date: 'DD/MM/AAAA',
    time: 'HH:MM',
    currency: 'R$ 0,00'
  };
  
  return placeholders[maskType] || '';
};

