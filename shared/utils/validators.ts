/**
 * Sistema de Validação de Dados do JapHub
 * 
 * Validadores por tipo de campo para garantir integridade dos dados
 */

export interface ValidationResult {
  isValid: boolean
  error?: string
}

export interface ValidationRule {
  type: 'required' | 'minLength' | 'maxLength' | 'min' | 'max' | 'pattern' | 'custom'
  value?: any
  message: string
  validator?: (value: any) => boolean
}

/**
 * Validador genérico que aplica múltiplas regras
 */
export const validateField = (value: any, rules: ValidationRule[]): ValidationResult => {
  for (const rule of rules) {
    const result = applyRule(value, rule)
    if (!result.isValid) {
      return result
    }
  }
  return { isValid: true }
}

/**
 * Aplica uma regra específica
 */
const applyRule = (value: any, rule: ValidationRule): ValidationResult => {
  switch (rule.type) {
    case 'required':
      if (value === null || value === undefined || value === '' || (typeof value === 'string' && value.trim() === '')) {
        return { isValid: false, error: rule.message }
      }
      break
    
    case 'minLength':
      if (typeof value === 'string' && value.length < rule.value) {
        return { isValid: false, error: rule.message }
      }
      break
    
    case 'maxLength':
      if (typeof value === 'string' && value.length > rule.value) {
        return { isValid: false, error: rule.message }
      }
      break
    
    case 'min':
      if (typeof value === 'number' && value < rule.value) {
        return { isValid: false, error: rule.message }
      }
      break
    
    case 'max':
      if (typeof value === 'number' && value > rule.value) {
        return { isValid: false, error: rule.message }
      }
      break
    
    case 'pattern':
      if (typeof value === 'string' && rule.value && !rule.value.test(value)) {
        return { isValid: false, error: rule.message }
      }
      break
    
    case 'custom':
      if (rule.validator && !rule.validator(value)) {
        return { isValid: false, error: rule.message }
      }
      break
  }
  
  return { isValid: true }
}

/**
 * Validadores específicos por tipo de campo
 */

// Validador de Email
export const validateEmail = (value: string): ValidationResult => {
  if (!value || value.trim() === '') {
    return { isValid: true } // Se vazio, deixar para validação de 'required'
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  
  if (!emailRegex.test(value)) {
    return { isValid: false, error: 'Email inválido. Use o formato: usuario@dominio.com' }
  }
  
  return { isValid: true }
}

// Validador de Número
export const validateNumber = (value: any, options?: { min?: number; max?: number; integer?: boolean }): ValidationResult => {
  if (value === '' || value === null || value === undefined) {
    return { isValid: true } // Se vazio, deixar para validação de 'required'
  }
  
  const num = typeof value === 'string' ? parseFloat(value) : value
  
  if (isNaN(num)) {
    return { isValid: false, error: 'Deve ser um número válido' }
  }
  
  if (options?.integer && !Number.isInteger(num)) {
    return { isValid: false, error: 'Deve ser um número inteiro (sem decimais)' }
  }
  
  if (options?.min !== undefined && num < options.min) {
    return { isValid: false, error: `Valor mínimo: ${options.min}` }
  }
  
  if (options?.max !== undefined && num > options.max) {
    return { isValid: false, error: `Valor máximo: ${options.max}` }
  }
  
  return { isValid: true }
}

// Validador de Data
export const validateDate = (value: string, options?: { minDate?: Date; maxDate?: Date; futureOnly?: boolean; pastOnly?: boolean }): ValidationResult => {
  if (!value || value.trim() === '') {
    return { isValid: true } // Se vazio, deixar para validação de 'required'
  }
  
  const date = new Date(value)
  
  if (isNaN(date.getTime())) {
    return { isValid: false, error: 'Data inválida' }
  }
  
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  
  if (options?.futureOnly && date < now) {
    return { isValid: false, error: 'Data deve ser no futuro' }
  }
  
  if (options?.pastOnly && date > now) {
    return { isValid: false, error: 'Data deve ser no passado' }
  }
  
  if (options?.minDate && date < options.minDate) {
    return { isValid: false, error: `Data mínima: ${options.minDate.toLocaleDateString('pt-BR')}` }
  }
  
  if (options?.maxDate && date > options.maxDate) {
    return { isValid: false, error: `Data máxima: ${options.maxDate.toLocaleDateString('pt-BR')}` }
  }
  
  return { isValid: true }
}

// Validador de Texto
export const validateText = (value: string, options?: { minLength?: number; maxLength?: number; pattern?: RegExp; patternMessage?: string }): ValidationResult => {
  if (!value || value.trim() === '') {
    return { isValid: true } // Se vazio, deixar para validação de 'required'
  }
  
  if (options?.minLength !== undefined && value.length < options.minLength) {
    return { isValid: false, error: `Mínimo de ${options.minLength} caracteres` }
  }
  
  if (options?.maxLength !== undefined && value.length > options.maxLength) {
    return { isValid: false, error: `Máximo de ${options.maxLength} caracteres` }
  }
  
  if (options?.pattern && !options.pattern.test(value)) {
    return { isValid: false, error: options.patternMessage || 'Formato inválido' }
  }
  
  return { isValid: true }
}

// Validador de Telefone (Brasil)
export const validatePhone = (value: string): ValidationResult => {
  if (!value || value.trim() === '') {
    return { isValid: true }
  }
  
  // Remove caracteres não numéricos
  const digits = value.replace(/\D/g, '')
  
  // Valida 10 ou 11 dígitos (fixo ou celular)
  if (digits.length !== 10 && digits.length !== 11) {
    return { isValid: false, error: 'Telefone deve ter 10 ou 11 dígitos' }
  }
  
  // Valida DDD
  const ddd = parseInt(digits.substring(0, 2))
  if (ddd < 11 || ddd > 99) {
    return { isValid: false, error: 'DDD inválido' }
  }
  
  return { isValid: true }
}

// Validador de CPF
export const validateCPF = (value: string): ValidationResult => {
  if (!value || value.trim() === '') {
    return { isValid: true }
  }
  
  const cpf = value.replace(/\D/g, '')
  
  if (cpf.length !== 11) {
    return { isValid: false, error: 'CPF deve ter 11 dígitos' }
  }
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1+$/.test(cpf)) {
    return { isValid: false, error: 'CPF inválido' }
  }
  
  // Validação dos dígitos verificadores
  let sum = 0
  let remainder
  
  for (let i = 1; i <= 9; i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (11 - i)
  }
  
  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cpf.substring(9, 10))) {
    return { isValid: false, error: 'CPF inválido' }
  }
  
  sum = 0
  for (let i = 1; i <= 10; i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (12 - i)
  }
  
  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cpf.substring(10, 11))) {
    return { isValid: false, error: 'CPF inválido' }
  }
  
  return { isValid: true }
}

// Validador de CNPJ
export const validateCNPJ = (value: string): ValidationResult => {
  if (!value || value.trim() === '') {
    return { isValid: true }
  }
  
  const cnpj = value.replace(/\D/g, '')
  
  if (cnpj.length !== 14) {
    return { isValid: false, error: 'CNPJ deve ter 14 dígitos' }
  }
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1+$/.test(cnpj)) {
    return { isValid: false, error: 'CNPJ inválido' }
  }
  
  // Validação dos dígitos verificadores
  let length = cnpj.length - 2
  let numbers = cnpj.substring(0, length)
  const digits = cnpj.substring(length)
  let sum = 0
  let pos = length - 7
  
  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--
    if (pos < 2) pos = 9
  }
  
  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  if (result !== parseInt(digits.charAt(0))) {
    return { isValid: false, error: 'CNPJ inválido' }
  }
  
  length = length + 1
  numbers = cnpj.substring(0, length)
  sum = 0
  pos = length - 7
  
  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--
    if (pos < 2) pos = 9
  }
  
  result = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  if (result !== parseInt(digits.charAt(1))) {
    return { isValid: false, error: 'CNPJ inválido' }
  }
  
  return { isValid: true }
}

// Validador de CEP
export const validateCEP = (value: string): ValidationResult => {
  if (!value || value.trim() === '') {
    return { isValid: true }
  }
  
  const cep = value.replace(/\D/g, '')
  
  if (cep.length !== 8) {
    return { isValid: false, error: 'CEP deve ter 8 dígitos' }
  }
  
  return { isValid: true }
}

// Validador de URL
export const validateURL = (value: string): ValidationResult => {
  if (!value || value.trim() === '') {
    return { isValid: true }
  }
  
  try {
    new URL(value)
    return { isValid: true }
  } catch {
    return { isValid: false, error: 'URL inválida. Use o formato: https://exemplo.com' }
  }
}

/**
 * Validador baseado em tipo de campo do formulário
 */
export const validateByFieldType = (
  value: any,
  fieldType: string,
  options?: any
): ValidationResult => {
  switch (fieldType) {
    case 'email':
      return validateEmail(value)
    
    case 'number':
      return validateNumber(value, options)
    
    case 'date':
      return validateDate(value, options)
    
    case 'text':
    case 'textarea':
      return validateText(value, options)
    
    case 'phone':
      return validatePhone(value)
    
    case 'cpf':
      return validateCPF(value)
    
    case 'cnpj':
      return validateCNPJ(value)
    
    case 'cep':
      return validateCEP(value)
    
    case 'url':
      return validateURL(value)
    
    case 'select':
    case 'checkbox':
      // Select e checkbox não precisam de validação de formato
      return { isValid: true }
    
    default:
      return { isValid: true }
  }
}

/**
 * Valida objeto completo baseado em schema de campos
 */
export interface FieldSchema {
  id: string
  type: string
  label: string
  required?: boolean
  validation?: any
}

export const validateFormData = (
  data: Record<string, any>,
  schema: FieldSchema[]
): Record<string, string> => {
  const errors: Record<string, string> = {}
  
  for (const field of schema) {
    const value = data[field.id]
    
    // Validação de obrigatoriedade
    if (field.required) {
      if (value === null || value === undefined || value === '' || 
          (typeof value === 'string' && value.trim() === '')) {
        errors[field.id] = `${field.label} é obrigatório`
        continue
      }
    }
    
    // Validação por tipo
    const result = validateByFieldType(value, field.type, field.validation)
    if (!result.isValid && result.error) {
      errors[field.id] = result.error
    }
  }
  
  return errors
}

