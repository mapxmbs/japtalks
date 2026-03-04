import React, { useState } from 'react'
import { FormField as FormFieldInterface } from '../../types/form'
import { formatCPF, formatCNPJ, formatPhone, formatCEP } from '../../utils/validation'
import { Star, Upload, PenTool, Loader2, X, CheckCircle, MapPin, Navigation } from 'lucide-react'
import { fileUploadService, UploadedFile } from '../../services/fileUploadService'
import toast from 'react-hot-toast'

interface FormFieldProps {
  field: FormFieldInterface
  value: any
  onChange: (value: any) => void
  error?: string | null
  onValidate?: (fieldId: string, value: any) => void
}

// Componente para campo de Geolocalização
const GeolocationField: React.FC<{
  field: FormFieldInterface
  value: any
  onChange: (value: any) => void
}> = ({ field, value, onChange }) => {
  const [isCapturing, setIsCapturing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [autoCaptured, setAutoCaptured] = useState(false)

  // Auto-captura quando o campo tem autoCapture habilitado (ex: widget hidden do JotForm)
  React.useEffect(() => {
    if (field.properties?.autoCapture && !value && !autoCaptured) {
      setAutoCaptured(true)
      captureLocation()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const captureLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocalização não é suportada pelo seu navegador')
      toast.error('Geolocalização não é suportada pelo seu navegador')
      return
    }

    setIsCapturing(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const geoData = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        }
        onChange(geoData)
        setIsCapturing(false)
        toast.success('Localização capturada com sucesso!')
      },
      (error) => {
        setIsCapturing(false)
        let errorMessage = 'Erro ao capturar localização'
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Permissão de localização negada'
            break
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Localização indisponível'
            break
          case error.TIMEOUT:
            errorMessage = 'Tempo esgotado para capturar localização'
            break
        }
        
        setError(errorMessage)
        toast.error(errorMessage)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const hasLocation = value && typeof value === 'object' && value.lat && value.lng

  return (
    <div className="space-y-4">
      {hasLocation ? (
        <div className="border-2 border-success-200 bg-success-50 rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-success-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <MapPin className="w-6 h-6 text-success-600" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-success-900 mb-2">Localização Capturada</p>
              <div className="text-sm text-success-700 space-y-1 mb-3">
                <p>📍 {value.lat.toFixed(6)}, {value.lng.toFixed(6)}</p>
                {value.accuracy && (
                  <p>Precisão: ~{Math.round(value.accuracy)}m</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={`https://www.google.com/maps?q=${value.lat},${value.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-primary-600 hover:text-primary-700 underline"
                >
                  Ver no Google Maps
                </a>
                <button
                  type="button"
                  onClick={captureLocation}
                  disabled={isCapturing}
                  className="text-sm font-medium text-neutral-500 hover:text-neutral-700"
                >
                  Capturar novamente
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={captureLocation}
          disabled={isCapturing}
          className={`w-full flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed rounded-2xl transition-all duration-200 ${
            isCapturing 
              ? 'border-primary-300 bg-primary-50' 
              : 'border-neutral-300 bg-neutral-50 hover:border-primary-400 hover:bg-primary-50/50'
          }`}
        >
          {isCapturing ? (
            <>
              <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
              <span className="text-lg font-medium text-primary-600">Capturando localização...</span>
            </>
          ) : (
            <>
              <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center">
                <Navigation className="w-8 h-8 text-primary-600" />
              </div>
              <span className="text-lg font-medium text-neutral-700">Capturar Minha Localização</span>
              <span className="text-sm text-neutral-500">Clique para compartilhar sua localização atual</span>
            </>
          )}
        </button>
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-danger-50 border border-danger-200 rounded-xl">
          <div className="w-10 h-10 bg-danger-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <X className="w-5 h-5 text-danger-600" />
          </div>
          <p className="text-sm font-medium text-danger-700">{error}</p>
        </div>
      )}
    </div>
  )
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
    // Estilos base para inputs modernos
    const inputBaseClass = "w-full px-4 py-4 text-lg bg-neutral-50 border-2 border-neutral-200 rounded-2xl focus:bg-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 outline-none transition-all duration-200 placeholder:text-neutral-400"
    
    switch (field.type) {
      case 'text':
      case 'email':
        return (
          <input
            type={field.type}
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder || 'Digite sua resposta...'}
            required={field.required}
            className={inputBaseClass}
            autoComplete={field.type === 'email' ? 'email' : 'off'}
            style={{ fontSize: '16px' }}
          />
        )

      case 'number':
        return (
          <input
            type="number"
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder || 'Digite um número...'}
            required={field.required}
            className={inputBaseClass}
            min={field.validation?.min}
            max={field.validation?.max}
            style={{ fontSize: '16px' }}
          />
        )

      case 'textarea':
        return (
          <textarea
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder || 'Digite sua resposta...'}
            required={field.required}
            rows={4}
            className={`${inputBaseClass} resize-none`}
            style={{ fontSize: '16px' }}
          />
        )

      case 'select':
        return (
          <select
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            required={field.required}
            className={`${inputBaseClass} cursor-pointer`}
            style={{ fontSize: '16px' }}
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
          <div className="space-y-3">
            {field.options?.map((option, index) => {
              const isSelected = value === option
              return (
                <label
                  key={index}
                  className={`group flex items-center gap-4 p-4 border-2 rounded-2xl cursor-pointer transition-all duration-200 touch-manipulation ${
                    isSelected 
                      ? 'border-primary-500 bg-primary-50 shadow-md' 
                      : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300 hover:bg-white'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                    isSelected 
                      ? 'border-primary-500 bg-primary-500' 
                      : 'border-neutral-300 group-hover:border-neutral-400'
                  }`}>
                    {isSelected && (
                      <div className="w-2.5 h-2.5 bg-white rounded-full" />
                    )}
                  </div>
                  <input
                    type="radio"
                    name={field.id}
                    value={option}
                    checked={isSelected}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  <span className={`text-base font-medium flex-1 ${isSelected ? 'text-primary-900' : 'text-neutral-700'}`}>
                    {option}
                  </span>
                </label>
              )
            })}
          </div>
        )

      case 'checkbox':
        return (
          <div className="space-y-3">
            {field.options?.map((option, index) => {
              const isSelected = Array.isArray(value) ? value.includes(option) : false
              return (
                <label
                  key={index}
                  className={`group flex items-center gap-4 p-4 border-2 rounded-2xl cursor-pointer transition-all duration-200 touch-manipulation ${
                    isSelected 
                      ? 'border-primary-500 bg-primary-50 shadow-md' 
                      : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300 hover:bg-white'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                    isSelected 
                      ? 'border-primary-500 bg-primary-500' 
                      : 'border-neutral-300 group-hover:border-neutral-400'
                  }`}>
                    {isSelected && (
                      <CheckCircle className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <input
                    type="checkbox"
                    name={field.id}
                    value={option}
                    checked={isSelected}
                    onChange={(e) => {
                      const checked = e.target.checked
                      const currentValues = Array.isArray(value) ? value : []
                      const newValues = checked
                        ? [...currentValues, option]
                        : currentValues.filter(v => v !== option)
                      onChange(newValues)
                    }}
                    className="sr-only"
                  />
                  <span className={`text-base font-medium flex-1 ${isSelected ? 'text-primary-900' : 'text-neutral-700'}`}>
                    {option}
                  </span>
                </label>
              )
            })}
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
            className={inputBaseClass}
            style={{ fontSize: '16px' }}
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
            className={inputBaseClass}
            style={{ fontSize: '16px' }}
          />
        )

      case 'rating':
        return (
          <div className="flex items-center justify-center sm:justify-start gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => onChange(star)}
                className={`p-2 rounded-xl transition-all duration-200 touch-manipulation ${
                  value >= star 
                    ? 'scale-110' 
                    : 'hover:scale-105 opacity-60 hover:opacity-100'
                }`}
              >
                <Star
                  className={`h-10 w-10 sm:h-12 sm:w-12 transition-all duration-200 ${
                    value >= star
                      ? 'text-yellow-400 fill-yellow-400 drop-shadow-lg'
                      : 'text-neutral-300 hover:text-yellow-300'
                  }`}
                />
              </button>
            ))}
            {value > 0 && (
              <span className="ml-4 text-lg font-semibold text-neutral-600">
                {value}/5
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
            className={inputBaseClass}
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
            className={inputBaseClass}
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
            className={inputBaseClass}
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
            className={inputBaseClass}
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
            className={inputBaseClass}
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
          <div className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-200 ${
            value ? 'border-success-300 bg-success-50' : 'border-neutral-300 bg-neutral-50 hover:border-neutral-400'
          }`}>
            {value ? (
              <>
                <div className="w-16 h-16 bg-success-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-success-600" />
                </div>
                <p className="text-lg font-semibold text-success-700 mb-2">
                  Assinado com sucesso
                </p>
                <button
                  type="button"
                  onClick={() => onChange(null)}
                  className="text-sm text-neutral-500 hover:text-neutral-700 underline"
                >
                  Remover assinatura
                </button>
              </>
            ) : (
              <>
                <PenTool className="h-12 w-12 text-neutral-400 mx-auto mb-4" />
                <p className="text-neutral-600 mb-4">
                  Clique para assinar digitalmente
                </p>
                <button
                  type="button"
                  onClick={() => onChange('assinado')}
                  className="px-6 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors touch-manipulation"
                >
                  Assinar Digitalmente
                </button>
              </>
            )}
          </div>
        )

      case 'table':
        return (
          <div className="overflow-x-auto rounded-2xl border-2 border-neutral-200">
            <table className="min-w-full">
              <tbody>
                {Array.from({ length: field.properties?.rows || 2 }).map((_, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-neutral-200 last:border-b-0">
                    {Array.from({ length: field.properties?.columns || 2 }).map((_, colIndex) => (
                      <td key={colIndex} className="border-r border-neutral-200 last:border-r-0">
                        <input
                          type="text"
                          value={value?.[rowIndex]?.[colIndex] || ''}
                          onChange={(e) => {
                            const newValue = value || Array(field.properties?.rows || 2).fill(null).map(() => Array(field.properties?.columns || 2).fill(''))
                            newValue[rowIndex][colIndex] = e.target.value
                            onChange([...newValue])
                          }}
                          className="w-full bg-neutral-50 p-4 text-base outline-none focus:bg-white transition-colors"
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

      case 'datetime':
        return (
          <input
            type="datetime-local"
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            required={field.required}
            className={inputBaseClass}
            min={field.properties?.minDate}
            max={field.properties?.maxDate}
            style={{ fontSize: '16px' }}
          />
        )

      case 'geolocation':
        return <GeolocationField field={field} value={value} onChange={onChange} />

      case 'address':
        return (
          <textarea
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder || 'Digite o endereço completo'}
            required={field.required}
            rows={3}
            className={`${inputBaseClass} resize-none`}
            style={{ fontSize: '16px' }}
          />
        )

      default:
        return (
          <input
            type="text"
            id={field.id}
            value={value || ''}
            onChange={handleChange}
            placeholder={field.placeholder || 'Digite sua resposta...'}
            required={field.required}
            className={inputBaseClass}
            style={{ fontSize: '16px' }}
          />
        )
    }
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Label da Pergunta - Estilo moderno */}
      <div className="text-center sm:text-left">
        <label
          htmlFor={field.id}
          className="block text-xl sm:text-2xl font-semibold text-neutral-900 mb-3"
        >
          {field.label}
          {field.required && (
            <span className="text-danger-500 ml-1">*</span>
          )}
        </label>
        
        {/* Texto de Ajuda */}
        {field.helpText && (
          <p className="text-sm sm:text-base text-neutral-500">
            {field.helpText}
          </p>
        )}
      </div>

      {/* Campo do Formulário */}
      <div className="max-w-xl mx-auto sm:mx-0">
        {renderField()}
      </div>

      {/* Validação de Campo - Estilo melhorado */}
      {error && (
        <div className="flex items-center justify-center sm:justify-start gap-2 p-3 bg-danger-50 border border-danger-200 rounded-xl animate-fade-in">
          <svg className="w-5 h-5 text-danger-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-medium text-danger-700">{error}</span>
        </div>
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
    <div className="space-y-4">
      <div className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-200 ${
        error 
          ? 'border-danger-300 bg-danger-50' 
          : uploading
          ? 'border-primary-300 bg-primary-50'
          : uploadedFile
          ? 'border-success-300 bg-success-50'
          : 'border-neutral-300 bg-neutral-50 hover:border-primary-400 hover:bg-primary-50/50'
      }`}>
        {uploading ? (
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mb-4">
              <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
            </div>
            <p className="text-lg font-medium text-primary-700">Enviando arquivo...</p>
            <p className="text-sm text-primary-500 mt-1">Por favor, aguarde</p>
          </div>
        ) : uploadedFile ? (
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 bg-success-100 rounded-2xl flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-success-600" />
            </div>
            <p className="text-lg font-semibold text-success-900 mb-1">
              {uploadedFile.originalName}
            </p>
            <p className="text-sm text-success-600 mb-4">
              {fileUploadService.formatFileSize(uploadedFile.size)}
            </p>
            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-danger-600 hover:text-danger-700 bg-danger-50 hover:bg-danger-100 rounded-xl transition-colors"
            >
              <X className="w-4 h-4" />
              Remover arquivo
            </button>
          </div>
        ) : (
          <>
            <div className="w-16 h-16 bg-neutral-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Upload className="w-8 h-8 text-neutral-400" />
            </div>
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
              className="cursor-pointer inline-block px-6 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors touch-manipulation"
            >
              Escolher Arquivo
            </label>
            <p className="mt-4 text-sm text-neutral-500">
              {field.properties?.maxSize 
                ? `Tamanho máximo: ${field.properties.maxSize}MB` 
                : 'Tamanho máximo: 10MB'}
            </p>
            {field.properties?.accept && (
              <p className="mt-1 text-xs text-neutral-400">
                Formatos: {field.properties.accept}
              </p>
            )}
          </>
        )}
      </div>
      {error && (
        <div className="flex items-center gap-2 p-3 bg-danger-50 border border-danger-200 rounded-xl">
          <X className="w-4 h-4 text-danger-500" />
          <span className="text-sm font-medium text-danger-700">{error}</span>
        </div>
      )}
    </div>
  )
}