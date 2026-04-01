/**
 * Exibição das respostas do formulário
 * Formatação por tipo de campo
 * Validação visual de campos obrigatórios
 * Layout responsivo para diferentes tipos
 */

import React from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { CheckCircle, XCircle, AlertCircle, FileText, Calendar, Mail, Phone, PenTool } from 'lucide-react'
import { FormField } from '../../types/form'
import { getSubmissionApiBaseURL } from '../../utils/apiBaseUrl'

interface SubmissionResponsesProps {
  responses: Record<string, any>
  formFields?: FormField[]
  className?: string
  showValidation?: boolean
}

const getFieldIcon = (type: string) => {
  switch (type) {
    case 'text':
    case 'textarea':
      return FileText
    case 'email':
      return Mail
    case 'phone':
      return Phone
    case 'date':
      return Calendar
    case 'select':
    case 'radio':
    case 'checkbox':
      return CheckCircle
    case 'signature':
      return PenTool
    default:
      return FileText
  }
}

const formatFieldValue = (value: any, field: FormField) => {
  if (value === null || value === undefined || value === '') {
    return 'Não informado'
  }

  switch (field.type) {
    case 'checkbox':
      return Array.isArray(value) ? value.join(', ') : value ? 'Sim' : 'Não'
    case 'date':
      return new Date(value).toLocaleDateString('pt-BR')
    case 'number':
      return typeof value === 'number' ? value.toLocaleString('pt-BR') : value
    case 'email':
    case 'phone':
    case 'url':
      return value
    case 'textarea':
      return value
    case 'select':
    case 'radio':
      return field.options?.find(opt => opt === value) || value
    case 'signature':
      if (typeof value === 'object' && value?.id) return '__SIGNATURE_FILE__'
      if (typeof value === 'string' && value) return 'Assinado digitalmente'
      return 'Não informado'
    default:
      return String(value)
  }
}

const getFieldValidation = (field: FormField, value: any) => {
  if (!field.required) return null

  const hasValue = value !== null && value !== undefined && value !== ''
  const isValid = hasValue && (
    field.type !== 'email' || 
    (typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
  )

  return {
    isValid,
    hasValue,
    message: !hasValue ? 'Campo obrigatório não preenchido' : !isValid ? 'Formato inválido' : null
  }
}

const SignaturePreview: React.FC<{ fileId: string }> = ({ fileId }) => {
  const [url, setUrl] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const token = localStorage.getItem('japhub_token')
        const apiBase = getSubmissionApiBaseURL()
        const res = await fetch(`${apiBase}/files/${fileId}/thumbnail`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) throw new Error()
        const blob = await res.blob()
        if (!cancelled) setUrl(URL.createObjectURL(blob))
      } catch {
        // fallback: show text
      }
    }
    load()
    return () => { cancelled = true }
  }, [fileId])

  if (url) {
    return (
      <div className="bg-gray-50 rounded-lg border border-gray-200 p-2 inline-block">
        <img src={url} alt="Assinatura" className="max-h-24 object-contain" />
      </div>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-green-700">
      <CheckCircle className="w-3.5 h-3.5" />
      Assinado digitalmente
    </span>
  )
}

const FieldResponse: React.FC<{
  field: FormField
  value: any
  showValidation?: boolean
}> = ({ field, value, showValidation = false }) => {
  const Icon = getFieldIcon(field.type)
  const formattedValue = formatFieldValue(value, field)
  const validation = showValidation ? getFieldValidation(field, value) : null

  return (
    <div className="space-y-2">
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0 mt-1">
          <Icon className="w-4 h-4 text-gray-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-japhub-text">
              {field.label}
            </label>
            {field.required && (
              <span className="text-red-500 text-xs">*</span>
            )}
            {showValidation && validation && (
              <div className="flex items-center">
                {validation.isValid ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-500" />
                )}
              </div>
            )}
          </div>
          
          <div
            className={clsx(
              'mt-1',
              DesignTokens.typography.bodySmall,
              validation && !validation.isValid ? 'text-red-600' : 'text-gray-700',
            )}
          >
            {field.type === 'signature' && typeof value === 'object' && value?.id ? (
              <SignaturePreview fileId={value.id} />
            ) : (
              formattedValue
            )}
          </div>

          {showValidation && validation && validation.message && (
            <div className={clsx(DesignTokens.typography.bodySmall, 'mt-1 flex items-center space-x-1 !text-red-600')}>
              <AlertCircle className="w-3 h-3" />
              <span>{validation.message}</span>
            </div>
          )}

          {field.helpText && (
            <div className={clsx(DesignTokens.typography.bodySmall, 'mt-1 text-gray-500')}>
              {field.helpText}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export const SubmissionResponses: React.FC<SubmissionResponsesProps> = ({
  responses,
  formFields = [],
  className = '',
  showValidation = false
}) => {
  // Se não há campos definidos, mostrar todas as respostas
  const fieldsToShow = formFields.length > 0 ? formFields : 
    Object.keys(responses).map(key => ({
      id: key,
      type: 'text' as const,
      label: key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
      required: false,
      helpText: undefined
    }))

  const getValidationSummary = () => {
    if (!showValidation) return null

    const requiredFields = fieldsToShow.filter(field => field.required)
    const invalidFields = requiredFields.filter(field => {
      const validation = getFieldValidation(field, responses[field.id])
      return validation && !validation.isValid
    })

    if (invalidFields.length === 0) return null

    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
        <div className="flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-medium text-red-800">
              Campos obrigatórios não preenchidos
            </h3>
            <p className="text-sm text-red-700 mt-1">
              {invalidFields.length} de {requiredFields.length} campos obrigatórios não foram preenchidos corretamente.
            </p>
            <ul className="mt-2 text-sm text-red-700 list-disc list-inside">
              {invalidFields.map(field => (
                <li key={field.id}>{field.label}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Resumo de validação */}
      {getValidationSummary()}

      {/* Respostas */}
      <div className="space-y-6">
        {fieldsToShow.map((field) => (
          <FieldResponse
            key={field.id}
            field={field}
            value={responses[field.id]}
            showValidation={showValidation}
          />
        ))}
      </div>

      {/* Campos adicionais não mapeados */}
      {formFields.length > 0 && (
        <>
          {Object.keys(responses).filter(key => 
            !formFields.some(field => field.id === key)
          ).map(key => (
            <FieldResponse
              key={key}
              field={{
                id: key,
                type: 'text',
                label: key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
                required: false,
                helpText: undefined
              }}
              value={responses[key]}
              showValidation={false}
            />
          ))}
        </>
      )}
    </div>
  )
}

// Componente compacto para uso em cards
export const SubmissionResponsesCompact: React.FC<{
  responses: Record<string, any>
  maxFields?: number
  className?: string
}> = ({ responses, maxFields = 3, className = '' }) => {
  const responseEntries = Object.entries(responses).slice(0, maxFields)
  const hasMore = Object.keys(responses).length > maxFields

  return (
    <div className={`space-y-2 ${className}`}>
      {responseEntries.map(([key, value]) => (
        <div key={key} className="text-sm">
          <span className="font-medium text-japhub-text">
            {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}:
          </span>
          <span className="ml-2 text-gray-600">
            {value ? String(value) : 'Não informado'}
          </span>
        </div>
      ))}
      {hasMore && (
        <div className="text-sm text-gray-500">
          +{Object.keys(responses).length - maxFields} campos adicionais
        </div>
      )}
    </div>
  )
}

export default SubmissionResponses

