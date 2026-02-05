import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Header } from '../components/layout/Header'
import { Loading } from '../components/layout/Loading'
import { FormField } from '../components/forms/FormField'
import { ProgressBar } from '../components/forms/ProgressBar'
import { NavigationButtons } from '../components/forms/NavigationButtons'
import { FormSummary } from '../components/forms/FormSummary'
import { Form } from '../types/form'
import { formApi } from '../services/formApi'
import { useFormValidation } from '../hooks/useFormValidation'
import { useConditionalLogic } from '../hooks/useConditionalLogic'
import { LoadingButton, LoadingOverlay } from '../components/ui/EnhancedLoading'
import { toast } from 'react-hot-toast'
import { 
  Save, 
  CheckCircle, 
  ChevronLeft, 
  ChevronRight,
  FileText,
  AlertCircle,
  Home,
  Sparkles,
  Cloud,
  CloudOff
} from 'lucide-react'

export const FormFill: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  
  const [form, setForm] = useState<Form | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentStep, setCurrentStep] = useState(0)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [draftId, setDraftId] = useState<string | null>(null)
  const [direction, setDirection] = useState<'next' | 'prev'>('next')
  
  // Ref para debounce do salvamento
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const hasUnsavedChangesRef = useRef(false)

  // Lógica condicional - filtrar campos visíveis
  const conditionalLogic = useConditionalLogic(form?.formSchema.fields || [])
  
  // Sincronizar valores do formData com o hook de lógica condicional
  // Usar useRef para evitar loop infinito
  const lastFormDataRef = useRef<string>('')
  
  useEffect(() => {
    if (!form) return
    
    // Serializar formData para comparar mudanças
    const formDataStr = JSON.stringify(formData)
    
    // Só atualizar se os dados realmente mudaram
    if (formDataStr !== lastFormDataRef.current) {
      lastFormDataRef.current = formDataStr
      
      // Atualizar todos os valores de uma vez
      Object.keys(formData).forEach(fieldId => {
        conditionalLogic.updateFieldValue(fieldId, formData[fieldId])
      })
    }
  }, [formData, form]) // Remover conditionalLogic das dependências

  // Campos visíveis baseados na lógica condicional
  const visibleFields = useMemo(() => {
    if (!form) return []
    return conditionalLogic.visibleFields
  }, [form, conditionalLogic.visibleFields])

  // Validação em tempo real - apenas para campos visíveis
  const validation = useFormValidation(visibleFields)

  // Função para salvar rascunho
  const saveDraft = useCallback(async (data: Record<string, any>) => {
    if (!form || !isAuthenticated) return
    
    try {
      setSaveStatus('saving')
      
      // Processar dados: se houver arquivos (objetos com id), extrair apenas o ID
      const processedData = { ...data }
      Object.keys(processedData).forEach(key => {
        const value = processedData[key]
        if (value && typeof value === 'object' && value.id) {
          processedData[key] = value.id
        }
      })
      
      const result = await formApi.saveDraft(form.id, processedData)
      
      if (result?.id) {
        setDraftId(result.id)
      }
      
      setSaveStatus('saved')
      hasUnsavedChangesRef.current = false
      
      // Resetar status após 2 segundos
      setTimeout(() => {
        setSaveStatus('idle')
      }, 2000)
    } catch (error) {
      console.error('Erro ao salvar rascunho:', error)
      setSaveStatus('error')
      // Não mostrar toast para não incomodar o usuário
    }
  }, [form, isAuthenticated])

  // Carregar formulário e rascunho
  useEffect(() => {
    const loadForm = async () => {
      if (!id) return
      
      try {
        setIsLoading(true)
        const formData = await formApi.getForm(id)
        setForm(formData)
        
        // Verificar se precisa de autenticação
        if (formData.formSchema.settings.requireAuthentication && !isAuthenticated) {
          toast.error('Este formulário requer login')
          navigate('/login')
          return
        }
        
        // Carregar rascunho se usuário estiver autenticado
        if (isAuthenticated) {
          try {
            const draft = await formApi.getDraft(id)
            if (draft && draft.submissionData) {
              setFormData(draft.submissionData as Record<string, any>)
              setDraftId(draft.id)
              toast.success('Rascunho carregado', { duration: 2000 })
            }
          } catch (err) {
            // Rascunho não encontrado é normal, não é erro
            console.log('Nenhum rascunho encontrado')
          }
        }
      } catch (err) {
        setError('Erro ao carregar formulário')
        console.error('Erro ao carregar formulário:', err)
      } finally {
        setIsLoading(false)
      }
    }

    loadForm()
  }, [id, isAuthenticated, navigate])
  
  // Salvamento automático com debounce
  useEffect(() => {
    // Limpar timeout anterior
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    
    // Não salvar se não houver dados ou se não estiver autenticado
    if (!form || !isAuthenticated || Object.keys(formData).length === 0) {
      return
    }
    
    // Marcar que há mudanças não salvas
    hasUnsavedChangesRef.current = true
    
    // Salvar após 2 segundos de inatividade
    saveTimeoutRef.current = setTimeout(() => {
      if (hasUnsavedChangesRef.current) {
        saveDraft(formData)
      }
    }, 2000)
    
    // Cleanup
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [formData, form, isAuthenticated, saveDraft])

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [fieldId]: value
    }))
    
    // Atualizar lógica condicional
    conditionalLogic.applyConditionalActions(fieldId, value)
    
    // Ajustar currentStep se o campo atual foi ocultado
    if (currentStep >= visibleFields.length) {
      setCurrentStep(Math.max(0, visibleFields.length - 1))
    }
  }

  const handleFieldValidate = (fieldId: string, value: any) => {
    validation.validateFieldValue(fieldId, value)
  }

  const handleNext = () => {
    setDirection('next')
    // Usar campos visíveis ao invés de todos os campos
    if (visibleFields.length > 0 && currentStep < visibleFields.length - 1) {
      setCurrentStep(prev => prev + 1)
    } else {
      setShowSummary(true)
    }
  }

  const handlePrevious = () => {
    setDirection('prev')
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }

  // Navegação por teclado
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (showSummary) return
    
    if (e.key === 'Enter' && !e.shiftKey) {
      const currentField = visibleFields[currentStep]
      // Não avançar com Enter em textarea ou se campo não preenchido
      if (currentField?.type === 'textarea') return
      if (!formData[currentField?.id]) return
      if (validation.hasError(currentField?.id)) return
      
      e.preventDefault()
      handleNext()
    }
  }, [currentStep, visibleFields, formData, validation, showSummary])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
  
  // Ajustar currentStep quando campos visíveis mudarem
  useEffect(() => {
    if (visibleFields.length > 0 && currentStep >= visibleFields.length) {
      setCurrentStep(Math.max(0, visibleFields.length - 1))
    }
  }, [visibleFields.length, currentStep])

  const handleSubmit = async () => {
    if (!form) return

    try {
      setIsSubmitting(true)
      
      // Processar dados: se houver arquivos (objetos com id), extrair apenas o ID
      const processedSubmissionData = { ...formData }
      Object.keys(processedSubmissionData).forEach(key => {
        const value = processedSubmissionData[key]
        // Se for um objeto de arquivo (tem id), usar apenas o ID
        if (value && typeof value === 'object' && value.id) {
          processedSubmissionData[key] = value.id
        }
      })

      const submissionData = {
        formId: form.id,
        submissionData: processedSubmissionData,
        submittedBy: user?.id || 'anonymous'
      }

      const result = await formApi.submitForm(submissionData)
      
      // Deletar rascunho após submissão bem-sucedida
      if (draftId && isAuthenticated) {
        try {
          await formApi.deleteDraft(form.id)
        } catch (err) {
          // Não bloquear se falhar ao deletar rascunho
          console.warn('Erro ao deletar rascunho:', err)
        }
      }
      
      toast.success('Formulário enviado com sucesso!')
      navigate('/success', { 
        state: { 
          formTitle: form.title,
          submissionId: result.id // Usar ID real retornado pela API
        }
      })
    } catch (err) {
      toast.error('Erro ao enviar formulário')
      console.error('Erro ao enviar formulário:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBackToForm = () => {
    setShowSummary(false)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-primary-50/30 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-primary-200 rounded-full animate-spin border-t-primary-600 mx-auto" />
            <Sparkles className="w-8 h-8 text-primary-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-neutral-600 mt-6 font-medium text-lg">Carregando formulário...</p>
        </div>
      </div>
    )
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-primary-50/30 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-danger-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-10 h-10 text-danger-600" />
          </div>
          <h1 className="text-2xl font-bold text-neutral-900 mb-3">
            Formulário não encontrado
          </h1>
          <p className="text-neutral-600 mb-8">
            O formulário solicitado não existe ou não está mais disponível.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 btn btn-primary px-6 py-3"
          >
            <Home className="w-5 h-5" />
            Voltar para Formulários
          </Link>
        </div>
      </div>
    )
  }

  // Usar campos visíveis ao invés de todos os campos
  const currentField = visibleFields[currentStep]
  const totalSteps = visibleFields.length
  const progress = totalSteps > 0 ? ((currentStep + 1) / totalSteps) * 100 : 0
  
  // Cor do setor para personalização
  const sectorColor = form.sector?.color || '#6366f1'
  
  // Se não houver campos visíveis ou campo atual não existe, mostrar loading
  if (!currentField && visibleFields.length > 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-primary-50/30 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-200 rounded-full animate-spin border-t-primary-600 mx-auto" />
          <p className="text-neutral-600 mt-4">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-primary-50/30 relative overflow-hidden">
      {/* Background decorativo */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute -top-48 -right-48 w-[500px] h-[500px] rounded-full blur-3xl opacity-20"
          style={{ backgroundColor: sectorColor }}
        />
        <div 
          className="absolute -bottom-48 -left-48 w-[500px] h-[500px] rounded-full blur-3xl opacity-10"
          style={{ backgroundColor: sectorColor }}
        />
      </div>
      
      {/* Header fixo minimalista */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-neutral-200/50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Voltar */}
          <Link 
            to="/" 
            className="flex items-center gap-2 text-neutral-600 hover:text-neutral-900 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            <span className="hidden sm:inline text-sm font-medium">Voltar</span>
          </Link>
          
          {/* Título e Setor */}
          <div className="flex items-center gap-3">
            <div 
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: sectorColor }}
            >
              <FileText className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-sm font-semibold text-neutral-900 line-clamp-1 max-w-[200px]">
                {form.title}
              </h1>
              {form.sector && (
                <p className="text-xs text-neutral-500">{form.sector.name}</p>
              )}
            </div>
          </div>
          
          {/* Indicador de salvamento */}
          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <div className="flex items-center text-xs">
                {saveStatus === 'saving' && (
                  <div className="flex items-center gap-1.5 text-primary-600">
                    <Cloud className="w-4 h-4 animate-pulse" />
                    <span className="hidden sm:inline">Salvando...</span>
                  </div>
                )}
                {saveStatus === 'saved' && (
                  <div className="flex items-center gap-1.5 text-success-600">
                    <CheckCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Salvo</span>
                  </div>
                )}
                {saveStatus === 'error' && (
                  <div className="flex items-center gap-1.5 text-danger-600">
                    <CloudOff className="w-4 h-4" />
                    <span className="hidden sm:inline">Erro</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        
        {/* Barra de progresso no header */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-neutral-100">
          <div 
            className="h-full transition-all duration-500 ease-out"
            style={{ 
              width: `${progress}%`,
              backgroundColor: sectorColor
            }}
          />
        </div>
      </header>
      
      {/* Loading Overlay para submissão */}
      <LoadingOverlay
        isVisible={isSubmitting}
        text="Enviando formulário..."
        variant="loading"
      />
      
      {/* Conteúdo Principal */}
      <main className="pt-20 pb-32 min-h-screen flex flex-col">
        {!showSummary ? (
          <div className="flex-1 flex flex-col items-center justify-center px-4">
            <div className="w-full max-w-2xl">
              {/* Indicador de passo */}
              <div className="flex items-center justify-center gap-2 mb-8">
                <span 
                  className="text-sm font-bold"
                  style={{ color: sectorColor }}
                >
                  {currentStep + 1}
                </span>
                <span className="text-sm text-neutral-400">de</span>
                <span className="text-sm text-neutral-600">{totalSteps}</span>
              </div>
              
              {/* Card da Pergunta */}
              <div 
                className={`bg-white rounded-3xl shadow-xl border border-neutral-200/50 p-6 sm:p-8 lg:p-10 transition-all duration-300 ${
                  direction === 'next' ? 'animate-slide-left' : 'animate-slide-right'
                }`}
                key={currentStep}
              >
                {currentField && (
                  <FormField
                    field={currentField}
                    value={formData[currentField.id] || ''}
                    onChange={(value) => handleFieldChange(currentField.id, value)}
                    error={validation.getError(currentField.id)}
                    onValidate={handleFieldValidate}
                  />
                )}
                
                {/* Dica de navegação */}
                {currentField?.type !== 'textarea' && formData[currentField?.id] && (
                  <div className="mt-6 text-center">
                    <p className="text-xs text-neutral-400">
                      Pressione <kbd className="px-1.5 py-0.5 bg-neutral-100 rounded text-neutral-600 font-mono">Enter ↵</kbd> para continuar
                    </p>
                  </div>
                )}
              </div>
              
              {/* Navegação */}
              <div className="mt-8 flex items-center justify-between">
                {/* Botão Anterior */}
                <button
                  onClick={handlePrevious}
                  disabled={currentStep === 0}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                    currentStep === 0
                      ? 'text-neutral-300 cursor-not-allowed'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-white hover:shadow-md active:scale-95'
                  }`}
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>
                
                {/* Indicadores de passos (dots) */}
                <div className="flex items-center gap-1.5">
                  {visibleFields.slice(
                    Math.max(0, currentStep - 2),
                    Math.min(visibleFields.length, currentStep + 3)
                  ).map((_, idx) => {
                    const actualIndex = Math.max(0, currentStep - 2) + idx
                    return (
                      <div
                        key={actualIndex}
                        className={`rounded-full transition-all duration-300 ${
                          actualIndex === currentStep
                            ? 'w-8 h-2'
                            : actualIndex < currentStep
                            ? 'w-2 h-2 opacity-60'
                            : 'w-2 h-2 opacity-30'
                        }`}
                        style={{ 
                          backgroundColor: actualIndex <= currentStep ? sectorColor : '#d1d5db'
                        }}
                      />
                    )
                  })}
                </div>
                
                {/* Botão Próximo */}
                <button
                  onClick={handleNext}
                  disabled={!currentField || !formData[currentField.id] || validation.hasError(currentField.id)}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
                    !currentField || !formData[currentField.id] || validation.hasError(currentField.id)
                      ? 'bg-neutral-100 text-neutral-300 cursor-not-allowed'
                      : 'text-white shadow-lg hover:shadow-xl active:scale-95'
                  }`}
                  style={{ 
                    backgroundColor: (!currentField || !formData[currentField.id] || validation.hasError(currentField.id)) 
                      ? undefined 
                      : sectorColor 
                  }}
                >
                  <span>{currentStep === totalSteps - 1 ? 'Revisar' : 'Próximo'}</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 px-4 py-8">
            <FormSummary
              form={form}
              formData={formData}
              visibleFields={visibleFields}
              onBack={handleBackToForm}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              sectorColor={sectorColor}
            />
          </div>
        )}
      </main>
    </div>
  )
}