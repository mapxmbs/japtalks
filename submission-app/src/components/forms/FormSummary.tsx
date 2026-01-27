import React from 'react'
import { ArrowLeft, Send, CheckCircle } from 'lucide-react'
import { Form, FormField } from '../../types/form'

interface FormSummaryProps {
  form: Form
  formData: Record<string, any>
  visibleFields?: FormField[]
  onBack: () => void
  onSubmit: () => void
  isSubmitting: boolean
}

export const FormSummary: React.FC<FormSummaryProps> = ({
  form,
  formData,
  visibleFields,
  onBack,
  onSubmit,
  isSubmitting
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

    return String(value)
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 lg:p-8">
      {/* Header da Revisão */}
      <div className="text-center mb-6 sm:mb-8">
        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
          <CheckCircle className="w-6 h-6 sm:w-8 sm:h-8 text-success-600" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
          Revisar Respostas
        </h2>
        <p className="text-sm sm:text-base text-gray-600">
          Verifique suas respostas antes de enviar o formulário
        </p>
      </div>

      {/* Resumo das Respostas */}
      <div className="space-y-4 sm:space-y-6 mb-6 sm:mb-8">
        {fieldsToShow.map((field, index) => (
          <div key={field.id} className="border-b border-gray-200 pb-3 sm:pb-4 last:border-b-0">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1 min-w-0 pr-2">
                <h3 className="font-medium text-gray-900 mb-1 text-sm sm:text-base">
                  {field.label}
                  {field.required && (
                    <span className="text-red-500 ml-1">*</span>
                  )}
                </h3>
                {field.helpText && (
                  <p className="text-gray-600 text-xs sm:text-sm">
                    {field.helpText}
                  </p>
                )}
              </div>
              <div className="flex-shrink-0">
                <span className="text-xs text-gray-500">
                  {index + 1}
                </span>
              </div>
            </div>
            <div className="mt-2 p-3 bg-gray-50 rounded-lg">
              <p className="text-gray-900 text-sm sm:text-base break-words">
                {formatValue(field, formData[field.id])}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Informações do Formulário */}
      <div className="bg-gray-50 rounded-lg p-3 sm:p-4 mb-6 sm:mb-8">
        <h3 className="font-medium text-gray-900 mb-3 text-sm sm:text-base">Informações do Formulário</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
          <div className="break-words">
            <span className="text-gray-600">Título:</span>
            <span className="ml-2 font-medium">{form.title}</span>
          </div>
          <div className="break-words">
            <span className="text-gray-600">Setor:</span>
            <span className="ml-2 font-medium">{form.sector?.name || 'N/A'}</span>
          </div>
          <div className="break-words">
            <span className="text-gray-600">Criado por:</span>
            <span className="ml-2 font-medium">{form.createdBy.name}</span>
          </div>
          <div className="break-words">
            <span className="text-gray-600">Data de criação:</span>
            <span className="ml-2 font-medium">
              {new Date(form.createdAt).toLocaleDateString('pt-BR')}
            </span>
          </div>
        </div>
      </div>

      {/* Botões de Ação */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 pt-4 sm:pt-6 border-t border-gray-200">
        <button
          onClick={onBack}
          disabled={isSubmitting}
          className="flex items-center justify-center space-x-2 px-4 sm:px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="text-sm sm:text-base">Voltar para Editar</span>
        </button>

        <button
          onClick={onSubmit}
          disabled={isSubmitting}
          className="flex items-center justify-center space-x-2 px-6 sm:px-8 py-3 bg-success-500 text-white rounded-lg font-medium hover:bg-success-600 focus:ring-2 focus:ring-success-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span className="text-sm sm:text-base">Enviando...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-sm sm:text-base">Enviar Formulário</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}