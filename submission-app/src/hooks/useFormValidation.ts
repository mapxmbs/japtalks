import { useState, useCallback, useMemo } from 'react'
import { FormField } from '../types/form'

export interface ValidationError {
  fieldId: string
  message: string
  type: 'required' | 'pattern' | 'min' | 'max' | 'email' | 'custom'
}

export interface ValidationResult {
  isValid: boolean
  errors: ValidationError[]
  hasError: (fieldId: string) => boolean
  getError: (fieldId: string) => string | null
}

export const useFormValidation = (fields: FormField[]) => {
  const [errors, setErrors] = useState<ValidationError[]>([])

  const validateField = useCallback((field: FormField, value: any): ValidationError | null => {
    // Validação de campo obrigatório
    if (field.required && (!value || (typeof value === 'string' && value.trim() === ''))) {
      return {
        fieldId: field.id,
        message: `${field.label} é obrigatório`,
        type: 'required'
      }
    }

    // Se o campo não é obrigatório e está vazio, não validar outras regras
    if (!value || (typeof value === 'string' && value.trim() === '')) {
      return null
    }

    // Validação de email
    if (field.type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(value)) {
        return {
          fieldId: field.id,
          message: 'Email inválido',
          type: 'email'
        }
      }
    }

    // Validação de número
    if (field.type === 'number') {
      const numValue = Number(value)
      if (isNaN(numValue)) {
        return {
          fieldId: field.id,
          message: 'Deve ser um número válido',
          type: 'custom'
        }
      }

      if (field.validation?.min !== undefined && numValue < field.validation.min) {
        return {
          fieldId: field.id,
          message: `Valor mínimo: ${field.validation.min}`,
          type: 'min'
        }
      }

      if (field.validation?.max !== undefined && numValue > field.validation.max) {
        return {
          fieldId: field.id,
          message: `Valor máximo: ${field.validation.max}`,
          type: 'max'
        }
      }
    }

    // Validação de padrão (regex)
    if (field.validation?.pattern) {
      const regex = new RegExp(field.validation.pattern)
      if (!regex.test(value)) {
        return {
          fieldId: field.id,
          message: 'Formato inválido',
          type: 'pattern'
        }
      }
    }

    return null
  }, [])

  const validateFieldValue = useCallback((fieldId: string, value: any) => {
    const field = fields.find(f => f.id === fieldId)
    if (!field) return

    const error = validateField(field, value)
    
    setErrors(prev => {
      const filtered = prev.filter(e => e.fieldId !== fieldId)
      return error ? [...filtered, error] : filtered
    })
  }, [fields, validateField])

  const validateAllFields = useCallback((formData: Record<string, any>) => {
    const newErrors: ValidationError[] = []
    
    fields.forEach(field => {
      const error = validateField(field, formData[field.id])
      if (error) {
        newErrors.push(error)
      }
    })

    setErrors(newErrors)
    return newErrors.length === 0
  }, [fields, validateField])

  const clearFieldError = useCallback((fieldId: string) => {
    setErrors(prev => prev.filter(e => e.fieldId !== fieldId))
  }, [])

  const clearAllErrors = useCallback(() => {
    setErrors([])
  }, [])

  const validationResult: ValidationResult = useMemo(() => ({
    isValid: errors.length === 0,
    errors,
    hasError: (fieldId: string) => errors.some(e => e.fieldId === fieldId),
    getError: (fieldId: string) => {
      const error = errors.find(e => e.fieldId === fieldId)
      return error ? error.message : null
    }
  }), [errors])

  return {
    ...validationResult,
    validateFieldValue,
    validateAllFields,
    clearFieldError,
    clearAllErrors
  }
}