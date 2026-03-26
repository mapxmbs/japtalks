import React from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { ArrowLeft, Send, CheckCircle, FileText, Edit3, Sparkles } from 'lucide-react'
import { Form, FormField } from '../../types/form'

interface FormSummaryProps {
  form: Form
  formData: Record<string, any>
  visibleFields?: FormField[]
  onBack: () => void
  onSubmit: () => void
  isSubmitting: boolean
  sectorColor?: string
}

export const FormSummary: React.FC<FormSummaryProps> = ({
  form,
  formData,
  visibleFields,
  onBack,
  onSubmit,
  isSubmitting,
  sectorColor = '#6366f1'
}) => {
  // Usar campos visíveis se fornecidos, senão usar todos os campos
  const fieldsToShow = visibleFields || form.formSchema.fields
  
  const formatValue = (field: any, value: any) => {
    if (value === null || value === undefined || value === '') {
      return 'Não informado'
    }

    if (Array.isArray(value)) {
      return value.join(', ')
    }

    if (field.type === 'checkbox' && typeof value === 'boolean') {
      return value ? 'Sim' : 'Não'
    }

    if (field.type === 'date' && value) {
      return new Date(value).toLocaleDateString('pt-BR')
    }

    if (field.type === 'time' && value) {
      return value
    }
    
    if (field.type === 'rating' && value) {
      return `${'★'.repeat(value)}${'☆'.repeat(5 - value)} (${value}/5)`
    }
    
    if (field.type === 'geolocation' && value?.lat && value?.lng) {
      return `📍 ${value.lat.toFixed(4)}, ${value.lng.toFixed(4)}`
    }
    
    if (field.type === 'file') {
      if (Array.isArray(value)) {
        return value.map((f: any) => `📎 ${f.originalName || 'arquivo'}`).join('\n')
      }
      if (value?.originalName) {
        return `📎 ${value.originalName}`
      }
    }

    return String(value)
  }
  
  const isValueEmpty = (value: any) => {
    return value === null || value === undefined || value === '' || 
           (Array.isArray(value) && value.length === 0)
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header Card */}
      <div className="bg-white rounded-3xl shadow-xl border border-neutral-200/50 p-6 sm:p-8 mb-6">
        <div className="text-center">
          {/* Ícone animado */}
          <div className="relative inline-block mb-6">
            <div 
              className="w-20 h-20 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: `${sectorColor}15` }}
            >
              <CheckCircle className="w-10 h-10" style={{ color: sectorColor }} />
            </div>
            <div 
              className="absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center animate-bounce"
              style={{ backgroundColor: sectorColor }}
            >
              <Sparkles className="w-3 h-3 text-white" />
            </div>
          </div>
          
          <h2 className="text-2xl sm:text-3xl font-bold text-japhub-text mb-2">
            Quase lá!
          </h2>
          <p className="text-neutral-500">
            Revise suas respostas antes de enviar
          </p>
        </div>
      </div>

      {/* Resumo das Respostas */}
      <div className="bg-white rounded-3xl shadow-xl border border-neutral-200/50 p-6 sm:p-8 mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `${sectorColor}15` }}
          >
            <FileText className="w-5 h-5" style={{ color: sectorColor }} />
          </div>
          <div>
            <h3 className={clsx(DesignTokens.typography.sectionTitle, 'text-japhub-text')}>Suas Respostas</h3>
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-neutral-500')}>
              {fieldsToShow.length} campos preenchidos
            </p>
          </div>
        </div>
        
        <div className="space-y-4">
          {fieldsToShow.map((field, index) => {
            const value = formData[field.id]
            const isEmpty = isValueEmpty(value)
            
            return (
              <div 
                key={field.id} 
                className={`group relative p-4 rounded-2xl border-2 transition-all duration-200 hover:shadow-md ${
                  isEmpty 
                    ? 'border-warning-200 bg-warning-50/50' 
                    : 'border-neutral-100 hover:border-neutral-200 bg-neutral-50/50'
                }`}
              >
                {/* Número do campo */}
                <div
                  className={clsx(
                    DesignTokens.typography.label,
                    'absolute -left-2 -top-3 flex h-6 w-6 items-center justify-center rounded-full font-bold text-white',
                  )}
                  style={{ backgroundColor: isEmpty ? '#f59e0b' : sectorColor }}
                >
                  {index + 1}
                </div>
                
                <div className="ml-2">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h4 className={clsx(DesignTokens.typography.label, 'mb-1 text-japhub-text')}>
                        {field.label}
                        {field.required && (
                          <span className="text-danger-500 ml-1">*</span>
                        )}
                      </h4>
                      <p
                        className={clsx(
                          DesignTokens.typography.bodySmall,
                          isEmpty ? 'italic text-warning-600' : 'text-neutral-700',
                        )}
                      >
                        {formatValue(field, value)}
                      </p>
                    </div>
                    
                    {/* Botão editar */}
                    <button
                      onClick={onBack}
                      className="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-white transition-all"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4 text-neutral-400" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Informações do Formulário */}
      <div className="bg-neutral-100 rounded-2xl p-4 sm:p-5 mb-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className={clsx(DesignTokens.typography.bodySmall, 'mb-1 block text-neutral-500')}>Formulário</span>
            <span className={clsx(DesignTokens.typography.label, 'text-japhub-text')}>{form.title}</span>
          </div>
          <div>
            <span className={clsx(DesignTokens.typography.bodySmall, 'mb-1 block text-neutral-500')}>Setor</span>
            <div className="flex items-center gap-2">
              <div
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: sectorColor }}
              />
              <span className={clsx(DesignTokens.typography.label, 'text-japhub-text')}>
                {form.sector?.name || 'Geral'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Botões de Ação */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <button
          onClick={onBack}
          disabled={isSubmitting}
          className={clsx(
            DesignTokens.typography.label,
            'flex items-center justify-center gap-2 rounded-2xl border-2 border-neutral-200 bg-white px-6 py-4 font-semibold text-neutral-700 transition-all duration-200 hover:border-neutral-300 hover:bg-neutral-50 focus:ring-2 focus:ring-neutral-400 focus:ring-offset-2 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Voltar e Editar</span>
        </button>

        <button
          onClick={onSubmit}
          disabled={isSubmitting}
          className={clsx(
            DesignTokens.typography.label,
            'flex items-center justify-center gap-2 rounded-2xl px-8 py-4 font-semibold text-white shadow-lg transition-all duration-200 hover:shadow-xl focus:ring-2 focus:ring-offset-2 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50',
          )}
          style={{ 
            backgroundColor: sectorColor,
            boxShadow: `0 10px 25px -5px ${sectorColor}40`
          }}
        >
          {isSubmitting ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Enviando...</span>
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              <span>Enviar Formulário</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}