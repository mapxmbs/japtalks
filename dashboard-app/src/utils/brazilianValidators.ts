/**
 * Validadores específicos para dados brasileiros
 */

/**
 * Remove caracteres não numéricos
 */
const removeNonNumeric = (value: string): string => {
  return value.replace(/\D/g, '');
};

/**
 * Valida CPF usando o algoritmo oficial
 */
export const validateCPF = (cpf: string): boolean => {
  const cleanCPF = removeNonNumeric(cpf);
  
  // CPF deve ter 11 dígitos
  if (cleanCPF.length !== 11) return false;
  
  // Verifica se todos os dígitos são iguais (inválido)
  if (/^(\d)\1{10}$/.test(cleanCPF)) return false;
  
  // Validação do primeiro dígito verificador
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
  }
  let digit = 11 - (sum % 11);
  if (digit >= 10) digit = 0;
  if (digit !== parseInt(cleanCPF.charAt(9))) return false;
  
  // Validação do segundo dígito verificador
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleanCPF.charAt(i)) * (11 - i);
  }
  digit = 11 - (sum % 11);
  if (digit >= 10) digit = 0;
  if (digit !== parseInt(cleanCPF.charAt(10))) return false;
  
  return true;
};

/**
 * Valida CNPJ usando o algoritmo oficial
 */
export const validateCNPJ = (cnpj: string): boolean => {
  const cleanCNPJ = removeNonNumeric(cnpj);
  
  // CNPJ deve ter 14 dígitos
  if (cleanCNPJ.length !== 14) return false;
  
  // Verifica se todos os dígitos são iguais (inválido)
  if (/^(\d)\1{13}$/.test(cleanCNPJ)) return false;
  
  // Validação do primeiro dígito verificador
  let length = cleanCNPJ.length - 2;
  let numbers = cleanCNPJ.substring(0, length);
  const digits = cleanCNPJ.substring(length);
  let sum = 0;
  let pos = length - 7;
  
  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  
  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== parseInt(digits.charAt(0))) return false;
  
  // Validação do segundo dígito verificador
  length = length + 1;
  numbers = cleanCNPJ.substring(0, length);
  sum = 0;
  pos = length - 7;
  
  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  
  result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== parseInt(digits.charAt(1))) return false;
  
  return true;
};

/**
 * Valida formato de CEP (apenas formato, não verifica se existe)
 */
export const validateCEPFormat = (cep: string): boolean => {
  const cleanCEP = removeNonNumeric(cep);
  return cleanCEP.length === 8;
};

/**
 * Busca informações de endereço pelo CEP usando ViaCEP
 */
export interface CEPData {
  cep: string;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
  erro?: boolean;
}

export const fetchCEPData = async (cep: string): Promise<CEPData | null> => {
  const cleanCEP = removeNonNumeric(cep);
  
  if (!validateCEPFormat(cleanCEP)) {
    return null;
  }
  
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cleanCEP}/json/`);
    const data = await response.json();
    
    if (data.erro) {
      return null;
    }
    
    return data;
  } catch (error) {
    console.error('Erro ao buscar CEP:', error);
    return null;
  }
};

/**
 * Valida telefone brasileiro (formato)
 * Aceita: (XX) XXXX-XXXX ou (XX) XXXXX-XXXX
 */
export const validatePhoneFormat = (phone: string): boolean => {
  const cleanPhone = removeNonNumeric(phone);
  
  // Telefone fixo: 10 dígitos (XX) XXXX-XXXX
  // Celular: 11 dígitos (XX) XXXXX-XXXX
  if (cleanPhone.length !== 10 && cleanPhone.length !== 11) {
    return false;
  }
  
  // Verifica se o DDD é válido (11-99)
  const ddd = parseInt(cleanPhone.substring(0, 2));
  if (ddd < 11 || ddd > 99) {
    return false;
  }
  
  // Para celular (11 dígitos), o terceiro dígito deve ser 9
  if (cleanPhone.length === 11) {
    const thirdDigit = parseInt(cleanPhone.charAt(2));
    if (thirdDigit !== 9) {
      return false;
    }
  }
  
  return true;
};

/**
 * Lista de DDDs válidos no Brasil
 */
export const VALID_DDDS = [
  11, 12, 13, 14, 15, 16, 17, 18, 19, // São Paulo
  21, 22, 24, // Rio de Janeiro
  27, 28, // Espírito Santo
  31, 32, 33, 34, 35, 37, 38, // Minas Gerais
  41, 42, 43, 44, 45, 46, // Paraná
  47, 48, 49, // Santa Catarina
  51, 53, 54, 55, // Rio Grande do Sul
  61, // Distrito Federal
  62, 64, // Goiás
  63, // Tocantins
  65, 66, // Mato Grosso
  67, // Mato Grosso do Sul
  68, // Acre
  69, // Rondônia
  71, 73, 74, 75, 77, // Bahia
  79, // Sergipe
  81, 87, // Pernambuco
  82, // Alagoas
  83, // Paraíba
  84, // Rio Grande do Norte
  85, 88, // Ceará
  86, 89, // Piauí
  91, 93, 94, // Pará
  92, 97, // Amazonas
  95, // Roraima
  96, // Amapá
  98, 99, // Maranhão
];

/**
 * Valida se o DDD é válido
 */
export const validateDDD = (ddd: number): boolean => {
  return VALID_DDDS.includes(ddd);
};

/**
 * Valida telefone brasileiro (formato + DDD)
 */
export const validatePhone = (phone: string): boolean => {
  const cleanPhone = removeNonNumeric(phone);
  
  if (!validatePhoneFormat(cleanPhone)) {
    return false;
  }
  
  const ddd = parseInt(cleanPhone.substring(0, 2));
  return validateDDD(ddd);
};

/**
 * Valida email (regex simples mas eficaz)
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Valida URL
 */
export const validateURL = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Interface para resultado de validação
 */
export interface ValidationResult {
  isValid: boolean;
  message?: string;
}

/**
 * Valida campo baseado no tipo
 */
export const validateField = (value: string, type: string): ValidationResult => {
  if (!value || value.trim() === '') {
    return { isValid: true }; // Validação de obrigatório é feita separadamente
  }

  switch (type) {
    case 'cpf':
      return {
        isValid: validateCPF(value),
        message: validateCPF(value) ? undefined : 'CPF inválido'
      };
    
    case 'cnpj':
      return {
        isValid: validateCNPJ(value),
        message: validateCNPJ(value) ? undefined : 'CNPJ inválido'
      };
    
    case 'cep':
      return {
        isValid: validateCEPFormat(value),
        message: validateCEPFormat(value) ? undefined : 'CEP inválido (deve ter 8 dígitos)'
      };
    
    case 'phone':
      return {
        isValid: validatePhone(value),
        message: validatePhone(value) ? undefined : 'Telefone inválido'
      };
    
    case 'email':
      return {
        isValid: validateEmail(value),
        message: validateEmail(value) ? undefined : 'E-mail inválido'
      };
    
    case 'url':
      return {
        isValid: validateURL(value),
        message: validateURL(value) ? undefined : 'URL inválida'
      };
    
    default:
      return { isValid: true };
  }
};

/**
 * Mensagens de erro padrão em português
 */
export const DEFAULT_ERROR_MESSAGES = {
  required: 'Este campo é obrigatório',
  cpf: 'CPF inválido',
  cnpj: 'CNPJ inválido',
  cep: 'CEP inválido',
  phone: 'Telefone inválido',
  email: 'E-mail inválido',
  url: 'URL inválida',
  minLength: (min: number) => `Deve ter no mínimo ${min} caracteres`,
  maxLength: (max: number) => `Deve ter no máximo ${max} caracteres`,
  min: (min: number) => `Valor mínimo: ${min}`,
  max: (max: number) => `Valor máximo: ${max}`,
  pattern: 'Formato inválido'
};

