import { Field, FormSchema } from '../validation/schemas';
import { logger } from '../utils/logger';

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export class SubmissionValidator {
  /**
   * Valida uma submissão contra o schema original do formulário
   */
  static validateSubmission(
    formSchema: FormSchema,
    submissionData: Record<string, any>
  ): ValidationResult {
    const errors: ValidationError[] = [];
    
    try {
      // Validar cada campo do formulário
      for (const field of formSchema.fields) {
        const fieldValue = submissionData[field.id];
        const fieldErrors = this.validateField(field, fieldValue);
        errors.push(...fieldErrors);
      }
      
      // Verificar se há campos extras não definidos no schema
      const definedFieldIds = formSchema.fields.map(f => f.id);
      const submittedFieldIds = Object.keys(submissionData);
      
      for (const submittedFieldId of submittedFieldIds) {
        if (!definedFieldIds.includes(submittedFieldId)) {
          errors.push({
            field: submittedFieldId,
            message: `Campo '${submittedFieldId}' não está definido no formulário`,
            code: 'FIELD_NOT_DEFINED'
          });
        }
      }
      
      logger.info('Validação de submissão concluída', {
        totalFields: formSchema.fields.length,
        errorsCount: errors.length,
        isValid: errors.length === 0
      });
      
      return {
        isValid: errors.length === 0,
        errors
      };
    } catch (error) {
      logger.error('Erro durante validação de submissão:', error);
      return {
        isValid: false,
        errors: [{
          field: 'system',
          message: 'Erro interno durante validação',
          code: 'INTERNAL_ERROR'
        }]
      };
    }
  }
  
  /**
   * Valida um campo individual
   */
  private static validateField(field: Field, value: any): ValidationError[] {
    const errors: ValidationError[] = [];
    
    // Verificar se campo obrigatório está presente
    if (field.required && (value === undefined || value === null || value === '')) {
      errors.push({
        field: field.id,
        message: `Campo '${field.label}' é obrigatório`,
        code: 'REQUIRED_FIELD_MISSING'
      });
      return errors; // Se campo obrigatório está ausente, não validar mais nada
    }
    
    // Se campo não é obrigatório e está vazio, não validar
    if (!field.required && (value === undefined || value === null || value === '')) {
      return errors;
    }
    
    // Validar tipo de campo
    const typeErrors = this.validateFieldType(field, value);
    errors.push(...typeErrors);
    
    // Validar regras específicas se não há erros de tipo
    if (typeErrors.length === 0 && field.validation) {
      const validationErrors = this.validateFieldRules(field, value);
      errors.push(...validationErrors);
    }
    
    return errors;
  }
  
  /**
   * Valida o tipo do campo
   */
  private static validateFieldType(field: Field, value: any): ValidationError[] {
    const errors: ValidationError[] = [];
    
    switch (field.type) {
      case 'email':
        if (typeof value !== 'string' || !this.isValidEmail(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um e-mail válido`,
            code: 'INVALID_EMAIL'
          });
        }
        break;
        
      case 'number':
        if (typeof value !== 'number' && !this.isValidNumber(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um número`,
            code: 'INVALID_NUMBER'
          });
        }
        break;
        
      case 'radio':
      case 'select':
        if (!field.options || !field.options.includes(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ter uma das opções: ${field.options?.join(', ') || 'não definidas'}`,
            code: 'INVALID_OPTION'
          });
        }
        break;
        
      case 'checkbox':
        // Se o campo tem opções, é um checkbox multi-select (array de strings)
        // Senão, é um checkbox simples (boolean)
        if (field.options && field.options.length > 0) {
          // Checkbox multi-select: aceitar array de strings
          if (!Array.isArray(value)) {
            errors.push({
              field: field.id,
              message: `Campo '${field.label}' deve ser uma lista de opções selecionadas`,
              code: 'INVALID_CHECKBOX_MULTI'
            });
          } else {
            // Validar que todos os valores estão nas opções disponíveis
            const invalidValues = value.filter((v: any) => !field.options?.includes(v));
            if (invalidValues.length > 0) {
              errors.push({
                field: field.id,
                message: `Campo '${field.label}' contém opções inválidas: ${invalidValues.join(', ')}. Opções válidas: ${field.options.join(', ')}`,
                code: 'INVALID_CHECKBOX_OPTIONS'
              });
            }
          }
        } else {
          // Checkbox simples: aceitar boolean
          if (typeof value !== 'boolean') {
            errors.push({
              field: field.id,
              message: `Campo '${field.label}' deve ser verdadeiro ou falso`,
              code: 'INVALID_BOOLEAN'
            });
          }
        }
        break;
        
      case 'date':
        if (!this.isValidDate(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma data válida`,
            code: 'INVALID_DATE'
          });
        }
        break;
      
      case 'time':
        if (!this.isValidTime(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um horário válido (HH:MM)`,
            code: 'INVALID_TIME'
          });
        }
        break;
      
      case 'datetime':
        if (!this.isValidDateTime(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma data e hora válidas`,
            code: 'INVALID_DATETIME'
          });
        }
        break;
        
      case 'text':
      case 'textarea':
        if (typeof value !== 'string') {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser texto`,
            code: 'INVALID_TEXT'
          });
        }
        break;
        
      case 'file':
        // Validação básica de arquivo (pode ser expandida)
        if (typeof value !== 'string' && !(value instanceof File)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um arquivo`,
            code: 'INVALID_FILE'
          });
        }
        break;
        
      case 'signature':
        // Validação básica de assinatura (pode ser expandida)
        if (typeof value !== 'string') {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma assinatura válida`,
            code: 'INVALID_SIGNATURE'
          });
        }
        break;
        
      case 'table':
        // Validação básica de tabela (pode ser expandida)
        if (!Array.isArray(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma tabela`,
            code: 'INVALID_TABLE'
          });
        }
        break;
      
      case 'rating':
        if (typeof value !== 'number' || value < 1 || value > 5) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma avaliação entre 1 e 5`,
            code: 'INVALID_RATING'
          });
        }
        break;

      case 'url':
        if (typeof value !== 'string' || !this.isValidUrl(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma URL válida`,
            code: 'INVALID_URL'
          });
        }
        break;

      case 'phone':
        if (typeof value !== 'string' || !this.isValidBrazilianPhone(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um telefone válido no formato (XX) XXXXX-XXXX`,
            code: 'INVALID_PHONE'
          });
        }
        break;

      case 'cep':
        if (typeof value !== 'string' || !this.isValidCEP(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um CEP válido no formato 00000-000`,
            code: 'INVALID_CEP'
          });
        }
        break;

      case 'cpf':
        if (typeof value !== 'string' || !this.isValidCPF(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um CPF válido`,
            code: 'INVALID_CPF'
          });
        }
        break;

      case 'cnpj':
        if (typeof value !== 'string' || !this.isValidCNPJ(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um CNPJ válido`,
            code: 'INVALID_CNPJ'
          });
        }
        break;
      
      case 'geolocation':
        if (!this.isValidGeolocation(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma geolocalização válida`,
            code: 'INVALID_GEOLOCATION'
          });
        }
        break;
      
      case 'address':
        // Address pode ser string ou objeto estruturado
        if (typeof value !== 'string' && !this.isValidAddressObject(value)) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um endereço válido`,
            code: 'INVALID_ADDRESS'
          });
        }
        break;
    }
    
    return errors;
  }
  
  /**
   * Valida regras específicas do campo
   */
  private static validateFieldRules(field: Field, value: any): ValidationError[] {
    const errors: ValidationError[] = [];
    
    if (!field.validation) return errors;
    
    const { min, max, pattern, message } = field.validation;
    
    // Validar comprimento mínimo
    if (min !== undefined) {
      if (typeof value === 'string' && value.length < min) {
        errors.push({
          field: field.id,
          message: message || `Campo '${field.label}' deve ter pelo menos ${min} caracteres`,
          code: 'MIN_LENGTH_ERROR'
        });
      } else if (typeof value === 'number' && value < min) {
        errors.push({
          field: field.id,
          message: message || `Campo '${field.label}' deve ser pelo menos ${min}`,
          code: 'MIN_VALUE_ERROR'
        });
      }
    }
    
    // Validar comprimento máximo
    if (max !== undefined) {
      if (typeof value === 'string' && value.length > max) {
        errors.push({
          field: field.id,
          message: message || `Campo '${field.label}' deve ter no máximo ${max} caracteres`,
          code: 'MAX_LENGTH_ERROR'
        });
      } else if (typeof value === 'number' && value > max) {
        errors.push({
          field: field.id,
          message: message || `Campo '${field.label}' deve ser no máximo ${max}`,
          code: 'MAX_VALUE_ERROR'
        });
      }
    }
    
    // Validar padrão regex
    if (pattern && typeof value === 'string') {
      const regex = new RegExp(pattern);
      if (!regex.test(value)) {
        errors.push({
          field: field.id,
          message: message || `Campo '${field.label}' não atende ao padrão requerido`,
          code: 'PATTERN_ERROR'
        });
      }
    }
    
    return errors;
  }
  
  /**
   * Utilitários de validação
   */
  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
  
  private static isValidNumber(value: any): boolean {
    return !isNaN(Number(value)) && isFinite(Number(value));
  }
  
  private static isValidDate(value: any): boolean {
    const date = new Date(value);
    return date instanceof Date && !isNaN(date.getTime());
  }
  
  /**
   * Valida URL
   */
  private static isValidUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      // Verifica se tem protocolo válido
      return ['http:', 'https:'].includes(urlObj.protocol);
    } catch {
      return false;
    }
  }

  /**
   * Valida telefone brasileiro
   * Aceita: (11) 99999-9999, 11999999999, +55 11 99999-9999
   */
  private static isValidBrazilianPhone(phone: string): boolean {
    // Remove espaços, parênteses, traços e +
    const cleanPhone = phone.replace(/[\s\-()]/g, '');
    
    // Remove código do país +55 se existir
    const phoneWithoutCountryCode = cleanPhone.replace(/^\+?55/, '');
    
    // Verifica se tem 10 ou 11 dígitos (fixo ou celular)
    if (phoneWithoutCountryCode.length !== 10 && phoneWithoutCountryCode.length !== 11) {
      return false;
    }
    
    // Verifica se todos são números
    if (!/^\d+$/.test(phoneWithoutCountryCode)) {
      return false;
    }
    
    // Verifica DDD válido (11 a 99)
    const ddd = parseInt(phoneWithoutCountryCode.substring(0, 2));
    if (ddd < 11 || ddd > 99) {
      return false;
    }
    
    // Se for celular (11 dígitos), verifica se começa com 9
    if (phoneWithoutCountryCode.length === 11) {
      const firstDigit = phoneWithoutCountryCode.charAt(2);
      if (firstDigit !== '9') {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Valida CEP brasileiro
   * Formato: 00000-000 ou 00000000
   */
  private static isValidCEP(cep: string): boolean {
    const cleanCEP = cep.replace(/\D/g, '');
    
    // Verifica se tem exatamente 8 dígitos
    if (cleanCEP.length !== 8) {
      return false;
    }
    
    // Verifica se não são todos números iguais
    if (/^(\d)\1{7}$/.test(cleanCEP)) {
      return false;
    }
    
    return true;
  }

  /**
   * Valida CPF brasileiro (com dígitos verificadores)
   */
  private static isValidCPF(cpf: string): boolean {
    // Remove caracteres não numéricos
    const cleanCPF = cpf.replace(/\D/g, '');
    
    // Verifica se tem 11 dígitos
    if (cleanCPF.length !== 11) {
      return false;
    }
    
    // Verifica se todos os dígitos são iguais (CPFs inválidos conhecidos)
    if (/^(\d)\1{10}$/.test(cleanCPF)) {
      return false;
    }
    
    // Validação do primeiro dígito verificador
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.charAt(9))) {
      return false;
    }
    
    // Validação do segundo dígito verificador
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.charAt(10))) {
      return false;
    }
    
    return true;
  }

  /**
   * Valida CNPJ brasileiro (com dígitos verificadores)
   */
  private static isValidCNPJ(cnpj: string): boolean {
    // Remove caracteres não numéricos
    const cleanCNPJ = cnpj.replace(/\D/g, '');
    
    // Verifica se tem 14 dígitos
    if (cleanCNPJ.length !== 14) {
      return false;
    }
    
    // Verifica se todos os dígitos são iguais (CNPJs inválidos conhecidos)
    if (/^(\d)\1{13}$/.test(cleanCNPJ)) {
      return false;
    }
    
    // Validação dos dígitos verificadores
    let length = 12;
    let numbers = cleanCNPJ.substring(0, length);
    const digits = cleanCNPJ.substring(length);
    let sum = 0;
    let pos = length - 7;
    
    // Primeiro dígito verificador
    for (let i = length; i >= 1; i--) {
      sum += parseInt(numbers.charAt(length - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(0))) {
      return false;
    }
    
    // Segundo dígito verificador
    length = 13;
    numbers = cleanCNPJ.substring(0, length);
    sum = 0;
    pos = length - 7;
    for (let i = length; i >= 1; i--) {
      sum += parseInt(numbers.charAt(length - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(1))) {
      return false;
    }
    
    return true;
  }

  /**
   * Valida horário (formato HH:MM ou HH:MM:SS)
   */
  private static isValidTime(value: any): boolean {
    if (typeof value !== 'string') return false;
    
    // Formato HH:MM ou HH:MM:SS
    const timeRegex = /^([0-1][0-9]|2[0-3]):([0-5][0-9])(:([0-5][0-9]))?$/;
    return timeRegex.test(value);
  }

  /**
   * Valida data e hora (formato ISO ou datetime local)
   */
  private static isValidDateTime(value: any): boolean {
    if (typeof value !== 'string') return false;
    
    // Tentar parsear como ISO date ou datetime-local
    const date = new Date(value);
    if (date instanceof Date && !isNaN(date.getTime())) {
      return true;
    }
    
    // Formato datetime-local: YYYY-MM-DDTHH:MM
    const datetimeLocalRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
    return datetimeLocalRegex.test(value);
  }

  /**
   * Valida objeto de geolocalização
   * Formato esperado: { lat: number, lng: number, accuracy?: number }
   */
  private static isValidGeolocation(value: any): boolean {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    
    const { lat, lng } = value;
    
    // Verificar se lat e lng existem e são números válidos
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return false;
    }
    
    // Verificar ranges válidos
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return false;
    }
    
    return true;
  }

  /**
   * Valida objeto de endereço estruturado
   * Formato esperado: { street?: string, city?: string, state?: string, zip?: string, country?: string }
   */
  private static isValidAddressObject(value: any): boolean {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    
    // Verificar se tem pelo menos um campo de endereço
    const addressFields = ['street', 'city', 'state', 'zip', 'country'];
    const hasAddressField = addressFields.some(field => 
      field in value && typeof value[field] === 'string'
    );
    
    return hasAddressField;
  }
}
