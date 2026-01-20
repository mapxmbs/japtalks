import React, { useState } from 'react'
import { FormField as FormFieldInterface } from '../../types/form'
import { formatCPF, formatCNPJ, formatPhone, formatCEP, validateCPF } from '../../utils/validation'
import { Star, Upload, PenTool, Loader2, X, CheckCircle } from 'lucide-react'
import { fileUploadService, UploadedFile } from '../../services/fileUploadService'
import toast from 'react-hot-toast'

interface FormFieldProps {
  field: FormFieldInterface
  value: any
  onChange: (value: any) => void
  error?: string | null
  onValidate?: (fieldId: string, value: any) => void
}

export const FormField: React.FC<FormFieldProps> = ({
  field,
  value,
  onChange,
  error,
  onValidate
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const newValue = field.type === 'checkbox' 
      ? (e.target as HTMLInputElement).checked
      : e.target.value
    onChange(newValue)
    
    // Validar em tempo real
    if (onValidate) {
      onValidate(field.id, newValue)
    }
  }

  const renderField = () => {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'tel':
        return (
          <input
            type={field.type}
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder}
            required={field.required}
            className="input w-full text-base sm:text-sm touch-manipulation"
            autoComplete={field.type === 'email' ? 'email' : field.type === 'tel' ? 'tel' : 'off'}
            style={{ fontSize: '16px' }} // Previne zoom no iOS
          />
        )

      case 'number':
        return (
          <input
            type="number"
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder}
            required={field.required}
            className="input w-full text-base sm:text-sm touch-manipulation"
            min={field.validation?.min}
            max={field.validation?.max}
            style={{ fontSize: '16px' }} // Previne zoom no iOS
          />
        )

      case 'textarea':
        return (
          <textarea
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder}
            required={field.required}
            rows={4}
            className="input w-full resize-none text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }} // Previne zoom no iOS
          />
        )

      case 'select':
        return (
          <select
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            required={field.required}
            className="input w-full text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }} // Previne zoom no iOS
          >
            <option value="">Selecione uma opção</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option}>
                {option}
              </option>
            ))}
          </select>
        )

      case 'radio':
        return (
          <div className="space-y-2 sm:space-y-3">
            {field.options?.map((option, index) => (
              <label
                key={index}
                className="flex items-center space-x-3 p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors touch-manipulation min-h-[44px]"
              >
                <input
                  type="radio"
                  name={field.id}
                  value={option}
                  checked={value === option}
                  onChange={handleChange}
                  className="w-4 h-4 text-primary-600 focus:ring-primary-500 flex-shrink-0"
                />
                <span className="text-gray-900 text-sm sm:text-base flex-1">{option}</span>
              </label>
            ))}
          </div>
        )

      case 'checkbox':
        return (
          <div className="space-y-2 sm:space-y-3">
            {field.options?.map((option, index) => (
              <label
                key={index}
                className="flex items-center space-x-3 p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors touch-manipulation min-h-[44px]"
              >
                <input
                  type="checkbox"
                  name={field.id}
                  value={option}
                  checked={Array.isArray(value) ? value.includes(option) : false}
                  onChange={(e) => {
                    const checked = e.target.checked
                    const currentValues = Array.isArray(value) ? value : []
                    const newValues = checked
                      ? [...currentValues, option]
                      : currentValues.filter(v => v !== option)
                    onChange(newValues)
                  }}
                  className="w-4 h-4 text-primary-600 focus:ring-primary-500 flex-shrink-0"
                />
                <span className="text-gray-900 text-sm sm:text-base flex-1">{option}</span>
              </label>
            ))}
          </div>
        )

      case 'date':
        return (
          <input
            type="date"
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            required={field.required}
            className="input w-full text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }} // Previne zoom no iOS
          />
        )

      case 'time':
        return (
          <input
            type="time"
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            required={field.required}
            className="input w-full text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }} // Previne zoom no iOS
          />
        )

      case 'rating':
        return (
          <div className="flex items-center space-x-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => onChange(star)}
                className="touch-manipulation min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <Star
                  className={`h-8 w-8 sm:h-10 sm:w-10 transition-colors ${
                    value >= star
                      ? 'text-yellow-400 fill-yellow-400'
                      : 'text-gray-300 hover:text-yellow-200'
                  }`}
                />
              </button>
            ))}
            {value > 0 && (
              <span className="ml-3 text-sm text-gray-600">
                {value} de 5
              </span>
            )}
          </div>
        )

      case 'url':
        return (
          <input
            type="url"
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder || 'https://exemplo.com'}
            required={field.required}
            className="input w-full text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }}
          />
        )

      case 'phone':
        return (
          <input
            type="tel"
            id={field.id}
            value={value || ''}
            onChange={(e) => {
              const formatted = formatPhone(e.target.value)
              onChange(formatted)
            }}
            placeholder={field.placeholder || '(11) 99999-9999'}
            required={field.required}
            maxLength={15}
            className="input w-full text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }}
          />
        )

      case 'cep':
        return (
          <input
            type="text"
            id={field.id}
            value={value || ''}
            onChange={(e) => {
              const formatted = formatCEP(e.target.value)
              onChange(formatted)
            }}
            placeholder={field.placeholder || '00000-000'}
            required={field.required}
            maxLength={9}
            className="input w-full text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }}
          />
        )

      case 'cpf':
        return (
          <input
            type="text"
            id={field.id}
            value={value || ''}
            onChange={(e) => {
              const formatted = formatCPF(e.target.value)
              onChange(formatted)
            }}
            placeholder={field.placeholder || '000.000.000-00'}
            required={field.required}
            maxLength={14}
            className="input w-full text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }}
          />
        )

      case 'cnpj':
        return (
          <input
            type="text"
            id={field.id}
            value={value || ''}
            onChange={(e) => {
              const formatted = formatCNPJ(e.target.value)
              onChange(formatted)
            }}
            placeholder={field.placeholder || '00.000.000/0000-00'}
            required={field.required}
            maxLength={18}
            className="input w-full text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }}
          />
        )

      case 'file':
        return (
          <FileUploadField
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        )

      case 'signature':
        return (
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center bg-gray-50">
            <PenTool className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-sm text-gray-600 mb-3">
              Campo de assinatura digital
            </p>
            <button
              type="button"
              onClick={() => onChange('assinado')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors touch-manipulation min-h-[44px]"
            >
              Assinar Digitalmente
            </button>
            {value && (
              <p className="mt-2 text-sm text-green-600 font-medium">
                ✓ Assinado
              </p>
            )}
          </div>
        )

      case 'table':
        return (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-gray-300 rounded-lg">
              <tbody>
                {Array.from({ length: field.properties?.rows || 2 }).map((_, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-gray-200 last:border-b-0">
                    {Array.from({ length: field.properties?.columns || 2 }).map((_, colIndex) => (
                      <td key={colIndex} className="border-r border-gray-200 last:border-r-0 p-2">
                        <input
                          type="text"
                          value={value?.[rowIndex]?.[colIndex] || ''}
                          onChange={(e) => {
                            const newValue = value || Array(field.properties?.rows || 2).fill(null).map(() => Array(field.properties?.columns || 2).fill(''))
                            newValue[rowIndex][colIndex] = e.target.value
                            onChange([...newValue])
                          }}
                          className="w-full border-none outline-none text-sm sm:text-base p-1 touch-manipulation"
                          placeholder={`R${rowIndex + 1}C${colIndex + 1}`}
                          style={{ fontSize: '16px' }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )

      default:
        return (
          <input
            type="text"
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder}
            required={field.required}
            className="input w-full text-base sm:text-sm touch-manipulation"
            style={{ fontSize: '16px' }} // Previne zoom no iOS
          />
        )
    }
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Label da Pergunta */}
      <div>
        <label
          htmlFor={field.id}
          className="block text-base sm:text-lg font-medium text-gray-900 mb-2 sm:mb-3"
        >
          {field.label}
          {field.required && (
            <span className="text-red-500 ml-1">*</span>
          )}
        </label>
        
        {/* Texto de Ajuda */}
        {field.helpText && (
          <p className="text-sm text-gray-600 mb-3 sm:mb-4">
            {field.helpText}
          </p>
        )}
      </div>

      {/* Campo do Formulário */}
      {renderField()}

      {/* Validação de Campo */}
      {error && (
        <p className="text-sm text-red-600 mt-2 flex items-start">
          <svg className="w-4 h-4 mr-1 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span className="flex-1">{error}</span>
        </p>
      )}
    </div>
  )
}

/**
 * Componente especializado para upload de arquivos
 */
interface FileUploadFieldProps {
  field: FormFieldInterface
  value: any
  onChange: (value: any) => void
  error?: string | null
}

const FileUploadField: React.FC<FileUploadFieldProps> = ({
  field,
  value,
  onChange,
  error
}) => {
  const [uploading, setUploading] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(
    typeof value === 'object' && value?.id ? value : null
  )

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validar arquivo
    const maxSizeMB = field.properties?.maxSize || 10
    const acceptedTypes = field.properties?.accept 
      ? field.properties.accept.split(',').map(t => t.trim())
      : undefined

    const validation = fileUploadService.validateFile(file, maxSizeMB, acceptedTypes)
    if (!validation.valid) {
      toast.error(validation.error || 'Arquivo inválido')
      e.target.value = '' // Limpar input
      return
    }

    // Fazer upload
    try {
      setUploading(true)
      const uploaded = await fileUploadService.uploadFile(file)
      setUploadedFile(uploaded)
      onChange(uploaded) // Armazenar objeto com ID do arquivo
      toast.success('Arquivo enviado com sucesso!')
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error)
      toast.error(error.message || 'Erro ao fazer upload do arquivo')
      e.target.value = '' // Limpar input em caso de erro
    } finally {
      setUploading(false)
    }
  }

  const handleRemove = () => {
    setUploadedFile(null)
    onChange(null)
  }

  const fileInputId = `file-${field.id}`

  return (
    <div className="space-y-3">
      <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
        error 
          ? 'border-red-300 bg-red-50' 
          : uploading
          ? 'border-blue-300 bg-blue-50'
          : uploadedFile
          ? 'border-green-300 bg-green-50'
          : 'border-gray-300 hover:border-gray-400 bg-gray-50'
      }`}>
        {uploading ? (
          <div className="flex flex-col items-center">
            <Loader2 className="h-12 w-12 text-blue-500 mx-auto mb-3 animate-spin" />
            <p className="text-sm text-gray-600">Enviando arquivo...</p>
          </div>
        ) : uploadedFile ? (
          <div className="flex flex-col items-center">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-900 mb-1">
              {uploadedFile.originalName}
            </p>
            <p className="text-xs text-gray-500 mb-3">
              {fileUploadService.formatFileSize(uploadedFile.size)}
            </p>
            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex items-center px-3 py-1.5 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
            >
              <X className="w-4 h-4 mr-1" />
              Remover
            </button>
          </div>
        ) : (
          <>
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <input
              type="file"
              id={fileInputId}
              onChange={handleFileSelect}
              required={field.required}
              accept={field.properties?.accept}
              className="hidden"
            />
            <label
              htmlFor={fileInputId}
              className="cursor-pointer inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors touch-manipulation min-h-[44px]"
            >
              Escolher Arquivo
            </label>
            <p className="mt-2 text-xs text-gray-500">
              {field.properties?.maxSize 
                ? `Tamanho máximo: ${field.properties.maxSize}MB` 
                : 'Tamanho máximo: 10MB'}
            </p>
            {field.properties?.accept && (
              <p className="mt-1 text-xs text-gray-500">
                Formatos aceitos: {field.properties.accept}
              </p>
            )}
          </>
        )}
      </div>
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  )
}