import React, { useEffect, useState } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { FormField as FormFieldInterface, FormHeaderStyle } from '../../types/form'
import { formatCPF, formatCNPJ, formatPhone, formatCEP } from '../../utils/validation'
import { Star, Upload, PenTool, Loader2, X, CheckCircle, MapPin, Navigation, Plus } from 'lucide-react'
import { RepeaterSubField } from '../../types/form'
import { fileUploadService, UploadedFile } from '../../services/fileUploadService'
import { isAllowedInstructionImageUrl } from '../../utils/safeImageUrl'
import { getPublicInstructionImageSrc } from '../../utils/instructionImageUrl'
import toast from 'react-hot-toast'
import { SearchableSelect } from './SearchableSelect'

/** Detecta se o campo é do tipo Sim/Não (não deve usar dropdown de pesquisa) */
function isYesNoField(field: FormFieldInterface): boolean {
  const opts = field.options || []
  return (
    opts.length === 2 &&
    opts.some((o) => /^sim$/i.test(String(o).trim())) &&
    opts.some((o) => /^n[aã]o$/i.test(String(o).trim()))
  )
}

/** Deve exibir como pesquisa com dropdown?
 *  - select: padrão sim (dropdown pesquisável)
 *  - radio/checkbox: padrão não (controles nativos), exceto se explicitamente habilitado
 *  - Sim/Não: nunca usar dropdown
 */
function shouldUseSearchDropdown(field: FormFieldInterface): boolean {
  if (isYesNoField(field)) return false
  if (field.type === 'radio' || field.type === 'checkbox') {
    return field.properties?.useSearchDropdown === true
  }
  return field.properties?.useSearchDropdown !== false
}

function getHeaderStyle(field: FormFieldInterface): FormHeaderStyle {
  return field.properties?.headerStyle ?? 'accent'
}

interface FormFieldProps {
  field: FormFieldInterface
  value: any
  onChange: (value: any) => void
  error?: string | null
  onValidate?: (fieldId: string, value: any) => void
  /** ID do formulário (necessário para exibir imagem enviada pelo builder) */
  formId?: string
}

/** Imagem de orientação com reset ao trocar src e fallback se a URL falhar (ex.: API incorreta). */
function InstructionOrientationImage({
  src,
  alt,
  caption,
}: {
  src: string
  alt: string
  caption: string
}) {
  const [loadError, setLoadError] = useState(false)
  useEffect(() => {
    setLoadError(false)
  }, [src])

  if (loadError) {
    return (
      <div
        className="rounded-xl border-2 border-dashed border-japhub-gray-medium/35 bg-japhub-gray-light px-4 py-8 text-center text-sm text-japhub-gray-medium"
        role="alert"
      >
        Não foi possível carregar a imagem. Confira se{' '}
        <code className="text-xs bg-japhub-white px-1 rounded">VITE_API_BASE_URL</code> aponta para o backend
        (terminando em <code className="text-xs bg-japhub-white px-1 rounded">/api</code>) e se o formulário está
        publicado.
      </div>
    )
  }

  return (
    <figure className="rounded-xl border-2 border-japhub-gray-medium/25 overflow-hidden bg-japhub-gray-light">
      <img
        src={src}
        alt={alt}
        className="w-full h-auto max-h-[min(70vh,560px)] object-contain mx-auto block"
        loading="lazy"
        decoding="async"
        onError={() => setLoadError(true)}
      />
      {caption ? (
        <figcaption className="px-3 py-2 text-xs text-japhub-gray-dark border-t border-japhub-gray-medium/20 bg-japhub-white">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  )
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
              <p className={clsx(DesignTokens.typography.pageSubtitle, 'mb-2 text-success-900')}>
                Localização Capturada
              </p>
              <div className={clsx(DesignTokens.typography.bodySmall, 'mb-3 space-y-1 text-success-700')}>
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
                  className={clsx(
                    DesignTokens.typography.label,
                    'text-primary-600 underline hover:text-primary-700',
                  )}
                >
                  Ver no Google Maps
                </a>
                <button
                  type="button"
                  onClick={captureLocation}
                  disabled={isCapturing}
                  className={clsx(DesignTokens.typography.label, 'text-neutral-500 hover:text-neutral-700')}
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
              <span className={clsx(DesignTokens.typography.sectionTitle, 'text-primary-600')}>
                Capturando localização...
              </span>
            </>
          ) : (
            <>
              <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center">
                <Navigation className="w-8 h-8 text-primary-600" />
              </div>
              <span className={clsx(DesignTokens.typography.sectionTitle, 'text-neutral-700')}>
                Capturar Minha Localização
              </span>
              <span className={clsx(DesignTokens.typography.bodySmall, 'text-neutral-500')}>
                Clique para compartilhar sua localização atual
              </span>
            </>
          )}
        </button>
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-danger-50 border border-danger-200 rounded-xl">
          <div className="w-10 h-10 bg-danger-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <X className="w-5 h-5 text-danger-600" />
          </div>
          <p className={clsx(DesignTokens.typography.label, 'text-danger-700')}>{error}</p>
        </div>
      )}
    </div>
  )
}

const RepeaterFieldComponent: React.FC<{
  field: FormFieldInterface
  value: any
  onChange: (value: any) => void
}> = ({ field, value, onChange }) => {
  const subFields: RepeaterSubField[] = field.properties?.subFields || []
  const minRows = field.properties?.minRows ?? 1
  const maxRows = field.properties?.maxRows ?? 20
  const rows: Record<string, any>[] = Array.isArray(value) ? value : []

  React.useEffect(() => {
    if (!Array.isArray(value) && minRows > 0) {
      const initial = Array.from({ length: minRows }, () => {
        const row: Record<string, any> = {}
        subFields.forEach(sf => { row[sf.id] = '' })
        return row
      })
      onChange(initial)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const addRow = () => {
    if (rows.length >= maxRows) return
    const newRow: Record<string, any> = {}
    subFields.forEach(sf => { newRow[sf.id] = '' })
    onChange([...rows, newRow])
  }

  const removeRow = (index: number) => {
    if (rows.length <= minRows) return
    onChange(rows.filter((_, i) => i !== index))
  }

  const updateCell = (rowIndex: number, sfId: string, val: any) => {
    const updated = rows.map((row, i) =>
      i === rowIndex ? { ...row, [sfId]: val } : row
    )
    onChange(updated)
  }

  const inputBaseClass = clsx(
    DesignTokens.typography.body,
    'w-full px-3 py-2.5 font-sans rounded-lg border border-japhub-gray-medium bg-neutral-50 text-japhub-text outline-none transition-all duration-200 placeholder:text-japhub-gray-medium focus:border-japhub-gray-dark focus:bg-white focus:ring-1 focus:ring-japhub-gray-dark/25',
  )

  if (subFields.length === 0) {
    return (
      <div
        className={clsx(
          DesignTokens.typography.bodySmall,
          'rounded-xl border-2 border-dashed border-neutral-200 py-6 text-center text-neutral-400',
        )}
      >
        Nenhum subcampo configurado
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {rows.map((row, rowIndex) => (
        <div
          key={rowIndex}
          className="border border-neutral-200 rounded-xl p-3 bg-white"
        >
          <div
            className="hidden sm:grid gap-3 items-end"
            style={{ gridTemplateColumns: `repeat(${subFields.length}, 1fr) 40px` }}
          >
            {subFields.map((sf) => (
              <div key={sf.id}>
                {rowIndex === 0 && (
                  <label className={clsx(DesignTokens.typography.pageSubtitle, 'mb-1 block text-japhub-text')}>
                    {sf.label}
                    {sf.required && <span className="text-red-500 ml-0.5">*</span>}
                  </label>
                )}
                {sf.type === 'select' ? (
                  <select
                    value={row[sf.id] || ''}
                    onChange={(e) => updateCell(rowIndex, sf.id, e.target.value)}
                    className={`${inputBaseClass} cursor-pointer`}
                    style={{ fontSize: '16px' }}
                  >
                    <option value="">Selecione</option>
                    {(sf.options || []).map((opt, i) => (
                      <option key={i} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : sf.type === 'date' ? (
                  <input
                    type="date"
                    value={row[sf.id] || ''}
                    onChange={(e) => updateCell(rowIndex, sf.id, e.target.value)}
                    className={inputBaseClass}
                    style={{ fontSize: '16px' }}
                  />
                ) : (
                  <input
                    type={sf.type === 'number' ? 'number' : sf.type === 'email' ? 'email' : 'text'}
                    value={row[sf.id] || ''}
                    onChange={(e) => updateCell(rowIndex, sf.id, e.target.value)}
                    placeholder={sf.placeholder || ''}
                    className={inputBaseClass}
                    style={{ fontSize: '16px' }}
                  />
                )}
              </div>
            ))}
            <div className={rowIndex === 0 && subFields.length > 0 ? 'mt-5' : ''}>
              <button
                type="button"
                onClick={() => removeRow(rowIndex)}
                disabled={rows.length <= minRows}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all ${
                  rows.length <= minRows
                    ? 'text-gray-200 cursor-not-allowed'
                    : 'text-white bg-amber-500 hover:bg-red-500 shadow-sm'
                }`}
                title="Remover linha"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:hidden">
            {subFields.map((sf) => (
              <div key={sf.id}>
                <label className={clsx(DesignTokens.typography.pageSubtitle, 'mb-1 block text-japhub-text')}>
                  {sf.label}
                  {sf.required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
                {sf.type === 'select' ? (
                  <select
                    value={row[sf.id] || ''}
                    onChange={(e) => updateCell(rowIndex, sf.id, e.target.value)}
                    className={`${inputBaseClass} cursor-pointer`}
                    style={{ fontSize: '16px' }}
                  >
                    <option value="">Selecione</option>
                    {(sf.options || []).map((opt, i) => (
                      <option key={i} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : sf.type === 'date' ? (
                  <input
                    type="date"
                    value={row[sf.id] || ''}
                    onChange={(e) => updateCell(rowIndex, sf.id, e.target.value)}
                    className={inputBaseClass}
                    style={{ fontSize: '16px' }}
                  />
                ) : (
                  <input
                    type={sf.type === 'number' ? 'number' : sf.type === 'email' ? 'email' : 'text'}
                    value={row[sf.id] || ''}
                    onChange={(e) => updateCell(rowIndex, sf.id, e.target.value)}
                    placeholder={sf.placeholder || ''}
                    className={inputBaseClass}
                    style={{ fontSize: '16px' }}
                  />
                )}
              </div>
            ))}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => removeRow(rowIndex)}
                disabled={rows.length <= minRows}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all ${
                  rows.length <= minRows
                    ? 'text-gray-200 cursor-not-allowed'
                    : 'text-white bg-amber-500 hover:bg-red-500 shadow-sm'
                }`}
                title="Remover linha"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}

      {rows.length < maxRows && (
        <button
          type="button"
          onClick={addRow}
          className={clsx(
            DesignTokens.typography.label,
            'flex items-center gap-2 rounded-xl bg-green-500 px-4 py-2.5 font-semibold text-white shadow-sm transition-colors hover:bg-green-600',
          )}
        >
          <Plus className="w-4 h-4" />
          Adicionar item
        </button>
      )}
    </div>
  )
}

export const FormField: React.FC<FormFieldProps> = ({
  field,
  value,
  onChange,
  error,
  onValidate,
  formId,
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
    // Contraste: borda visível, fundo levemente cinza nos inputs para não misturar com o branco do card
    const inputBaseClass = clsx(
      DesignTokens.typography.body,
      'w-full rounded-lg border-2 border-japhub-gray-medium bg-neutral-50 px-4 py-3 font-sans text-japhub-text outline-none transition-all duration-200 placeholder:text-japhub-gray-medium focus:border-japhub-gray-dark focus:bg-white focus:ring-2 focus:ring-japhub-gray-dark/25 disabled:cursor-not-allowed disabled:bg-japhub-gray-light disabled:opacity-50',
    )

    if (field.properties?.autoIncrement) {
      return (
        <div className="flex items-center gap-3">
          <input
            type="text"
            id={field.id}
            value={value || ''}
            readOnly
            disabled
            className={`${inputBaseClass} !bg-japhub-gray-light !text-japhub-gray-dark font-semibold tabular-nums`}
            style={{ fontSize: '16px' }}
          />
          <span className="text-xs text-japhub-gray-medium whitespace-nowrap font-medium">
            Gerado automaticamente
          </span>
        </div>
      )
    }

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
        if (shouldUseSearchDropdown(field) && (field.options?.length ?? 0) > 0) {
          return (
            <SearchableSelect
              id={field.id}
              options={field.options || []}
              value={value ?? ''}
              onChange={(v) => {
                onChange(v)
                if (onValidate) onValidate(field.id, v)
              }}
              placeholder={field.placeholder || 'Selecione uma opção'}
              required={field.required}
            />
          )
        }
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
        if (shouldUseSearchDropdown(field) && (field.options?.length ?? 0) > 0) {
          return (
            <SearchableSelect
              id={field.id}
              options={field.options || []}
              value={value ?? ''}
              onChange={(v) => {
                onChange(v)
                if (onValidate) onValidate(field.id, v)
              }}
              placeholder={field.placeholder || 'Pesquisar e selecionar...'}
              required={field.required}
            />
          )
        }
        return (
          <div className="space-y-3">
            {field.options?.map((option, index) => {
              const isSelected = value === option
              return (
                <label
                  key={index}
                  className={`group flex items-center gap-4 p-3 border-2 rounded-lg cursor-pointer transition-all duration-200 touch-manipulation ${
                    isSelected 
                      ? 'border-japhub-gray-dark bg-japhub-gray-light shadow-sm' 
                      : 'border-japhub-gray-medium bg-neutral-50 hover:border-japhub-gray-dark/70 hover:bg-japhub-gray-light'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
                    isSelected 
                      ? 'border-japhub-gray-dark bg-japhub-gray-dark' 
                      : 'border-japhub-gray-medium group-hover:border-japhub-gray-dark'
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
                  <span className={clsx(DesignTokens.typography.label, 'flex-1 text-japhub-text')}>{option}</span>
                </label>
              )
            })}
          </div>
        )

      case 'checkbox':
        if (shouldUseSearchDropdown(field) && (field.options?.length ?? 0) > 0) {
          return (
            <SearchableSelect
              id={field.id}
              options={field.options || []}
              value={Array.isArray(value) ? value : []}
              onChange={(v) => {
                const arr = Array.isArray(v) ? v : [v]
                onChange(arr)
                if (onValidate) onValidate(field.id, arr)
              }}
              multiple
              placeholder={field.placeholder || 'Pesquisar e selecionar...'}
              required={field.required}
            />
          )
        }
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => {
              const isSelected = Array.isArray(value) ? value.includes(option) : false
              return (
                <label
                  key={index}
                  className={`group flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer transition-all duration-200 touch-manipulation ${
                    isSelected 
                      ? 'border-japhub-gray-dark bg-japhub-gray-light shadow-sm' 
                      : 'border-japhub-gray-medium bg-neutral-50 hover:border-japhub-gray-dark/70 hover:bg-japhub-gray-light'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0 ${
                    isSelected 
                      ? 'border-japhub-gray-dark bg-japhub-gray-dark' 
                      : 'border-japhub-gray-medium group-hover:border-japhub-gray-dark'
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
                  <span className={clsx(DesignTokens.typography.label, 'flex-1 text-japhub-text')}>{option}</span>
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
              <span className={clsx(DesignTokens.typography.sectionTitle, 'ml-4 text-neutral-600')}>{value}/5</span>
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
                <p className={clsx(DesignTokens.typography.sectionTitle, 'mb-2 text-success-700')}>Assinado com sucesso</p>
                <button
                  type="button"
                  onClick={() => onChange(null)}
                  className={clsx(DesignTokens.typography.label, 'text-neutral-500 underline hover:text-neutral-700')}
                >
                  Remover assinatura
                </button>
              </>
            ) : (
              <>
                <PenTool className="h-12 w-12 text-neutral-400 mx-auto mb-4" />
                <p className={clsx(DesignTokens.typography.body, 'mb-4 text-neutral-600')}>
                  Clique para assinar digitalmente
                </p>
                <button
                  type="button"
                  onClick={() => onChange('assinado')}
                  className={clsx(
                    DesignTokens.typography.label,
                    'touch-manipulation rounded-xl bg-primary-600 px-6 py-3 text-white transition-colors hover:bg-primary-700',
                  )}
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
            type="date"
            id={field.id}
            value={value && String(value).includes('T') ? String(value).slice(0, 10) : (value || '')}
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

      case 'repeater':
        return <RepeaterFieldComponent field={field} value={value} onChange={onChange} />

      case 'display_image':
        return null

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

  if (field.type === 'display_image') {
    const imageFileId = field.properties?.imageFileId
    const rawUrl = (field.properties?.imageUrl || '').trim()
    const manualOk = Boolean(rawUrl && isAllowedInstructionImageUrl(rawUrl))
    const fromUpload =
      imageFileId && formId ? getPublicInstructionImageSrc(formId, field.id) : null
    const src = fromUpload || (manualOk ? rawUrl : null)
    const alt =
      field.properties?.imageAlt?.trim() ||
      field.label?.trim() ||
      'Imagem de orientação'
    const caption =
      field.helpText?.trim() ||
      field.properties?.helpText?.trim() ||
      ''

    return (
      <div className="space-y-2">
        {field.label?.trim() ? (
          <p className="text-sm font-semibold text-japhub-text">{field.label}</p>
        ) : null}
        {src ? (
          <InstructionOrientationImage src={src} alt={alt} caption={caption} />
        ) : (
          <div
            className="rounded-xl border-2 border-dashed border-japhub-gray-medium/35 bg-japhub-gray-light px-4 py-8 text-center text-sm text-japhub-gray-medium"
            role="status"
          >
            {imageFileId && !formId
              ? 'Formulário sem identificador — não é possível exibir a imagem enviada.'
              : imageFileId
                ? 'Imagem ainda não disponível. Salve e publique o formulário com esta configuração.'
                : rawUrl
                  ? 'Não foi possível usar esta URL. Use https://, http:// ou caminho /…'
                  : 'Imagem de orientação não configurada.'}
          </div>
        )}
      </div>
    )
  }

  if (field.type === 'header') {
    const headerStyle = getHeaderStyle(field)
    const subtitle = field.helpText || field.properties?.helpText

    const titleEl = (
      <h3
        className={
          headerStyle === 'card'
            ? 'text-base font-bold text-japhub-text'
            : 'text-lg font-semibold text-japhub-text tracking-tight'
        }
      >
        {field.label}
      </h3>
    )

    const subtitleEl =
      subtitle != null && String(subtitle).trim() !== '' ? (
        <p
          className={`text-sm text-gray-600 leading-relaxed ${
            headerStyle === 'card' ? 'mt-2' : 'mt-1.5'
          }`}
        >
          {subtitle}
        </p>
      ) : null

    if (headerStyle === 'minimal') {
      return (
        <div className="pb-0.5">
          {titleEl}
          {subtitleEl}
        </div>
      )
    }

    if (headerStyle === 'card') {
      return (
        <div className="rounded-lg border-x border-gray-200/90 border-b-0 border-t-0 bg-gradient-to-br from-gray-50 to-gray-100/70 px-4 py-3 shadow-none">
          {titleEl}
          {subtitleEl}
        </div>
      )
    }

    return (
      <div className="border-l-[3px] border-japhub-gray-dark pl-3.5 py-0.5">
        {titleEl}
        {subtitleEl}
      </div>
    )
  }

  return (
    <div className="space-y-3 form-field">
      <label
        htmlFor={field.id}
        className={clsx('form-label block text-japhub-text', DesignTokens.typography.pageSubtitle)}
      >
        {field.label}
        {field.required && <span className="form-required ml-0.5">*</span>}
      </label>
      {field.helpText && (
        <p className={clsx('form-help mt-0.5', DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>
          {field.helpText}
        </p>
      )}
      <div>{renderField()}</div>
      {error && (
        <p className={clsx('form-error mt-1', DesignTokens.typography.bodySmall, '!text-red-600')}>{error}</p>
      )}
    </div>
  )
}

/**
 * Componente especializado para upload de arquivos.
 * Suporta modo single (padrão) e multiple (field.properties.multiple).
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
  const isMultiple = field.properties?.multiple !== false
  const [uploading, setUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const dragCounterRef = React.useRef(0)

  const uploadedFiles: UploadedFile[] = React.useMemo(() => {
    if (!value) return []
    if (Array.isArray(value)) return value.filter((v: any) => v?.id)
    if (typeof value === 'object' && value?.id) return [value]
    return []
  }, [value])

  const maxSizeMB = field.properties?.maxSize || 10
  const rawAccept = field.properties?.accept?.trim()
  const acceptedTypes =
    rawAccept && rawAccept.length > 0
      ? rawAccept.split(',').map((t: string) => t.trim()).filter(Boolean)
      : undefined
  const restrictFileTypes = Boolean(acceptedTypes && acceptedTypes.length > 0)

  const processFiles = async (files: File[]) => {
    if (files.length === 0) return

    for (const file of files) {
      const validation = fileUploadService.validateFile(
        file,
        maxSizeMB,
        restrictFileTypes ? acceptedTypes : undefined
      )
      if (!validation.valid) {
        toast.error(`${file.name}: ${validation.error || 'Arquivo inválido'}`)
        return
      }
    }

    try {
      setUploading(true)
      const newUploaded = await fileUploadService.uploadFiles(files, undefined, {
        relaxedMimeValidation: !restrictFileTypes,
      })

      if (isMultiple) {
        const merged = [...uploadedFiles, ...newUploaded]
        onChange(merged)
        toast.success(
          newUploaded.length === 1
            ? 'Arquivo enviado com sucesso!'
            : `${newUploaded.length} arquivos enviados com sucesso!`
        )
      } else {
        onChange(newUploaded[0])
        toast.success('Arquivo enviado com sucesso!')
      }
    } catch (err: any) {
      console.error('Erro ao fazer upload:', err)
      toast.error(err.message || 'Erro ao fazer upload do arquivo')
    } finally {
      setUploading(false)
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    await processFiles(Array.from(files))
    e.target.value = ''
  }

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current++
    if (e.dataTransfer.types.includes('Files')) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current--
    if (dragCounterRef.current === 0) {
      setIsDragging(false)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current = 0
    setIsDragging(false)

    const droppedFiles = Array.from(e.dataTransfer.files)
    if (!isMultiple && droppedFiles.length > 1) {
      toast.error('Este campo aceita apenas um arquivo')
      return
    }
    await processFiles(droppedFiles)
  }

  const handleRemove = (fileId?: string) => {
    if (isMultiple && fileId) {
      const remaining = uploadedFiles.filter((f) => f.id !== fileId)
      onChange(remaining.length > 0 ? remaining : null)
    } else {
      onChange(null)
    }
  }

  const fileInputId = `file-${field.id}`
  const hasFiles = uploadedFiles.length > 0

  return (
    <div className="space-y-4">
      {/* Lista de arquivos já enviados */}
      {hasFiles && (
        <div className="space-y-2">
          {uploadedFiles.map((file) => (
            <div
              key={file.id}
              className="flex items-center gap-3 p-3 bg-success-50 border border-success-200 rounded-xl"
            >
              <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className={clsx(DesignTokens.typography.label, 'truncate text-success-900')}>{file.originalName}</p>
                <p className={clsx(DesignTokens.typography.bodySmall, 'text-success-600')}>
                  {fileUploadService.formatFileSize(file.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(file.id)}
                className="p-1.5 text-danger-500 hover:text-danger-700 hover:bg-danger-50 rounded-lg transition-colors flex-shrink-0"
                title="Remover"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Área de upload com drag-and-drop */}
      {(isMultiple || !hasFiles) && (
        <div
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-200 ${
            isDragging
              ? 'border-primary-500 bg-primary-50 scale-[1.02] ring-4 ring-primary-100'
              : error
              ? 'border-danger-300 bg-danger-50'
              : uploading
              ? 'border-primary-300 bg-primary-50'
              : 'border-neutral-300 bg-neutral-50 hover:border-primary-400 hover:bg-primary-50/50'
          }`}
        >
          {uploading ? (
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mb-4">
                <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
              </div>
              <p className={clsx(DesignTokens.typography.sectionTitle, 'text-primary-700')}>
                Enviando arquivo{isMultiple ? 's' : ''}...
              </p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 text-primary-500')}>Por favor, aguarde</p>
            </div>
          ) : isDragging ? (
            <div className="flex flex-col items-center pointer-events-none">
              <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Upload className="w-8 h-8 text-primary-600 animate-bounce" />
              </div>
              <p className={clsx(DesignTokens.typography.sectionTitle, 'text-primary-700')}>Solte o arquivo aqui</p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 text-primary-500')}>
                {isMultiple ? 'Você pode soltar vários arquivos' : 'Solte um arquivo para enviar'}
              </p>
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
                required={field.required && !hasFiles}
                accept={restrictFileTypes ? field.properties?.accept?.trim() : undefined}
                multiple={isMultiple}
                className="hidden"
              />
              <label
                htmlFor={fileInputId}
                className={clsx(
                  DesignTokens.typography.label,
                  'inline-block cursor-pointer touch-manipulation rounded-lg bg-japhub-gray-dark px-5 py-2.5 text-white transition-colors hover:bg-black',
                )}
              >
                {hasFiles ? 'Adicionar mais arquivos' : `Escolher Arquivo${isMultiple ? 's' : ''}`}
              </label>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-4 text-neutral-500')}>
                ou arraste e solte {isMultiple ? 'seus arquivos' : 'seu arquivo'} aqui
              </p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2 text-neutral-500')}>
                {field.properties?.maxSize
                  ? `Tamanho máximo: ${field.properties.maxSize}MB`
                  : 'Tamanho máximo: 10MB'}
                {restrictFileTypes
                  ? ` · Formatos: ${field.properties?.accept?.trim()}`
                  : ' · Qualquer tipo de arquivo'}
              </p>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 bg-danger-50 border border-danger-200 rounded-xl">
          <X className="w-4 h-4 text-danger-500" />
          <span className={clsx(DesignTokens.typography.label, 'text-danger-700')}>{error}</span>
        </div>
      )}
    </div>
  )
}