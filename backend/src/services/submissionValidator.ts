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
   * Avalia se uma regra condicional é verdadeira dado os dados submetidos
   */
  private static evaluateRule(
    rule: { field: string; operator: string; value: string },
    submissionData: Record<string, any>,
    fields: Field[]
  ): boolean {
    if (!rule || !rule.field) return true;

    const fieldRef = rule.field;
    let fieldValue = submissionData[fieldRef];

    // Tentar resolver pelo name do campo → valor pelo id
    if (fieldValue === undefined) {
      const referencedField = fields.find(f => (f as any).name === fieldRef);
      if (referencedField) {
        fieldValue = submissionData[referencedField.id];
      }
    }

    // Tentar case-insensitive
    if (fieldValue === undefined) {
      const lowerRef = fieldRef.toLowerCase();
      const referencedField = fields.find(f => (f as any).name?.toLowerCase() === lowerRef);
      if (referencedField) {
        fieldValue = submissionData[referencedField.id];
      }
    }

    const { operator, value: conditionValue } = rule;

    if (operator === 'is_empty') {
      return fieldValue === undefined || fieldValue === null || fieldValue === '';
    }

    if (operator === 'is_not_empty') {
      return fieldValue !== undefined && fieldValue !== null && fieldValue !== '';
    }

    if (fieldValue === undefined || fieldValue === null || fieldValue === '') {
      return false;
    }

    const fieldValueStr = String(fieldValue).toLowerCase();
    const conditionValueStr = String(conditionValue).toLowerCase();

    switch (operator) {
      case 'equals':
        return fieldValue === conditionValue || fieldValueStr === conditionValueStr;
      case 'not_equals':
        return fieldValue !== conditionValue && fieldValueStr !== conditionValueStr;
      case 'contains':
        return fieldValueStr.includes(conditionValueStr);
      case 'not_contains':
        return !fieldValueStr.includes(conditionValueStr);
      case 'starts_with':
        return fieldValueStr.startsWith(conditionValueStr);
      case 'ends_with':
        return fieldValueStr.endsWith(conditionValueStr);
      case 'greater_than': {
        const a = parseFloat(fieldValue);
        const b = parseFloat(conditionValue);
        return !isNaN(a) && !isNaN(b) ? a > b : fieldValueStr > conditionValueStr;
      }
      case 'less_than': {
        const a = parseFloat(fieldValue);
        const b = parseFloat(conditionValue);
        return !isNaN(a) && !isNaN(b) ? a < b : fieldValueStr < conditionValueStr;
      }
      default:
        return true;
    }
  }

  /**
   * Determina se um campo está visível baseado na lógica condicional e nos dados submetidos
   */
  private static isFieldVisible(
    field: Field,
    submissionData: Record<string, any>,
    allFields: Field[]
  ): boolean {
    const conditional = (field as any).conditional || (field as any).conditionalLogic;
    if (!conditional) return true;

    let conditionMet = true;

    // Format: conditionalLogic { fieldId, operator, value }
    if (conditional.fieldId && conditional.operator) {
      conditionMet = this.evaluateRule(
        { field: conditional.fieldId, operator: conditional.operator, value: conditional.value },
        submissionData,
        allFields
      );
    }
    // Format: conditional { rules[], logic, actions[] }
    else if (conditional.rules && Array.isArray(conditional.rules) && conditional.rules.length > 0) {
      const logic = conditional.logic || 'AND';
      if (logic === 'AND') {
        conditionMet = conditional.rules.every((rule: any) =>
          this.evaluateRule(rule, submissionData, allFields)
        );
      } else {
        conditionMet = conditional.rules.some((rule: any) =>
          this.evaluateRule(rule, submissionData, allFields)
        );
      }
    }
    // Format: single rule { field, operator, value }
    else if (conditional.field && conditional.operator) {
      conditionMet = this.evaluateRule(conditional, submissionData, allFields);
    }
    else {
      return true;
    }

    // Interpretar ações
    if (conditional.actions && Array.isArray(conditional.actions) && conditional.actions.length > 0) {
      const hasHideAction = conditional.actions.some((a: any) => a.type === 'hide');
      if (hasHideAction) {
        return !conditionMet;
      }
      return conditionMet;
    }

    return conditionMet;
  }

  /**
   * Valida uma submissão contra o schema original do formulário
   */
  static validateSubmission(
    formSchema: FormSchema,
    submissionData: Record<string, any>
  ): ValidationResult {
    const errors: ValidationError[] = [];
    
    try {
      const allFields = formSchema.fields;

      for (const field of allFields) {
        // Pular campos de layout (não coletam dados)
        if (field.type === 'header' || field.type === 'display_image') {
          continue;
        }

        // Pular validação de campos autoIncrement (preenchidos pelo backend)
        if ((field as any).properties?.autoIncrement) {
          continue;
        }

        // Pular validação de campos ocultos por lógica condicional
        if (!this.isFieldVisible(field, submissionData, allFields)) {
          continue;
        }

        const fieldValue = submissionData[field.id];
        const fieldErrors = this.validateField(field, fieldValue);
        errors.push(...fieldErrors);
      }
      
      // Verificar se há campos extras não definidos no schema
      const definedFieldIds = allFields.map(f => f.id);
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
        totalFields: allFields.length,
        visibleFields: allFields.filter(f => this.isFieldVisible(f, submissionData, allFields)).length,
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
    
    const isEmpty = value === undefined || value === null || value === '' 
      || (Array.isArray(value) && value.length === 0);

    if (field.required && isEmpty) {
      errors.push({
        field: field.id,
        message: `Campo '${field.label}' é obrigatório`,
        code: 'REQUIRED_FIELD_MISSING'
      });
      return errors;
    }
    
    if (!field.required && isEmpty) {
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
        if (field.options && field.options.length > 0) {
          const normalizedValue = String(value).trim().toLowerCase();
          const hasMatch = field.options.some(
            opt => String(opt).trim().toLowerCase() === normalizedValue
          );
          if (!hasMatch) {
            errors.push({
              field: field.id,
              message: `Campo '${field.label}' deve ter uma das opções: ${field.options.join(', ')}`,
              code: 'INVALID_OPTION'
            });
          }
        }
        break;
        
      case 'checkbox':
        if (field.options && field.options.length > 0) {
          const valArray = Array.isArray(value) ? value : [value];
          const normalizedOpts = field.options.map(o => String(o).trim().toLowerCase());
          const invalidValues = valArray.filter(
            (v: any) => !normalizedOpts.includes(String(v).trim().toLowerCase())
          );
          if (invalidValues.length > 0) {
            errors.push({
              field: field.id,
              message: `Campo '${field.label}' contém opções inválidas: ${invalidValues.join(', ')}. Opções válidas: ${field.options.join(', ')}`,
              code: 'INVALID_CHECKBOX_OPTIONS'
            });
          }
        } else {
          if (typeof value !== 'boolean' && value !== 'true' && value !== 'false') {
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
        if (typeof value !== 'string' && typeof value !== 'object') {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser um arquivo`,
            code: 'INVALID_FILE'
          });
        }
        break;
        
      case 'signature':
        if (typeof value !== 'string' && !(typeof value === 'object' && value !== null && typeof value.id === 'string')) {
          errors.push({
            field: field.id,
            message: `Campo '${field.label}' deve ser uma assinatura válida`,
            code: 'INVALID_SIGNATURE'
          });
        }
        break;
        
      case 'table':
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
  
  private static isValidUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return ['http:', 'https:'].includes(urlObj.protocol);
    } catch {
      return false;
    }
  }

  private static isValidBrazilianPhone(phone: string): boolean {
    const cleanPhone = phone.replace(/[\s\-()]/g, '');
    const phoneWithoutCountryCode = cleanPhone.replace(/^\+?55/, '');
    
    if (phoneWithoutCountryCode.length !== 10 && phoneWithoutCountryCode.length !== 11) {
      return false;
    }
    
    if (!/^\d+$/.test(phoneWithoutCountryCode)) {
      return false;
    }
    
    const ddd = parseInt(phoneWithoutCountryCode.substring(0, 2));
    if (ddd < 11 || ddd > 99) {
      return false;
    }
    
    if (phoneWithoutCountryCode.length === 11) {
      const firstDigit = phoneWithoutCountryCode.charAt(2);
      if (firstDigit !== '9') {
        return false;
      }
    }
    
    return true;
  }

  private static isValidCEP(cep: string): boolean {
    const cleanCEP = cep.replace(/\D/g, '');
    if (cleanCEP.length !== 8) {
      return false;
    }
    if (/^(\d)\1{7}$/.test(cleanCEP)) {
      return false;
    }
    return true;
  }

  private static isValidCPF(cpf: string): boolean {
    const cleanCPF = cpf.replace(/\D/g, '');
    if (cleanCPF.length !== 11) {
      return false;
    }
    if (/^(\d)\1{10}$/.test(cleanCPF)) {
      return false;
    }
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.charAt(9))) {
      return false;
    }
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

  private static isValidCNPJ(cnpj: string): boolean {
    const cleanCNPJ = cnpj.replace(/\D/g, '');
    if (cleanCNPJ.length !== 14) {
      return false;
    }
    if (/^(\d)\1{13}$/.test(cleanCNPJ)) {
      return false;
    }
    let length = 12;
    let numbers = cleanCNPJ.substring(0, length);
    const digits = cleanCNPJ.substring(length);
    let sum = 0;
    let pos = length - 7;
    for (let i = length; i >= 1; i--) {
      sum += parseInt(numbers.charAt(length - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(0))) {
      return false;
    }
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

  private static isValidTime(value: any): boolean {
    if (typeof value !== 'string') return false;
    const timeRegex = /^([0-1][0-9]|2[0-3]):([0-5][0-9])(:([0-5][0-9]))?$/;
    return timeRegex.test(value);
  }

  private static isValidDateTime(value: any): boolean {
    if (typeof value !== 'string') return false;
    const date = new Date(value);
    if (date instanceof Date && !isNaN(date.getTime())) {
      return true;
    }
    const datetimeLocalRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
    return datetimeLocalRegex.test(value);
  }

  private static isValidGeolocation(value: any): boolean {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const { lat, lng } = value;
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return false;
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return false;
    }
    return true;
  }

  private static isValidAddressObject(value: any): boolean {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const addressFields = ['street', 'city', 'state', 'zip', 'country'];
    const hasAddressField = addressFields.some(field => 
      field in value && typeof value[field] === 'string'
    );
    return hasAddressField;
  }
}
