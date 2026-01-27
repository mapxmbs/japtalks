import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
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
import { Save, CheckCircle } from 'lucide-react'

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
    // Usar campos visíveis ao invés de todos os campos
    if (visibleFields.length > 0 && currentStep < visibleFields.length - 1) {
      setCurrentStep(prev => prev + 1)
    } else {
      setShowSummary(true)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }
  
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
      <div className="min-h-screen bg-gray-50">
        <Header user={user} isAuthenticated={isAuthenticated} />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <Loading />
          </div>
        </div>
      </div>
    )
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header user={user} isAuthenticated={isAuthenticated} />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Formulário não encontrado
            </h1>
            <p className="text-gray-600 mb-6">
              O formulário solicitado não existe ou não está disponível.
            </p>
            <button
              onClick={() => navigate('/')}
              className="btn btn-primary"
            >
              Voltar para Formulários
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Usar campos visíveis ao invés de todos os campos
  const currentField = visibleFields[currentStep]
  const totalSteps = visibleFields.length
  const progress = totalSteps > 0 ? ((currentStep + 1) / totalSteps) * 100 : 0
  
  // Se não houver campos visíveis ou campo atual não existe, mostrar loading
  if (!currentField && visibleFields.length > 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header user={user} isAuthenticated={isAuthenticated} />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <Loading />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={user} isAuthenticated={isAuthenticated} />
      
      {/* Loading Overlay para submissão */}
      <LoadingOverlay
        isVisible={isSubmitting}
        text="Enviando formulário..."
        variant="loading"
      />
      
      <main className="container mx-auto px-4 py-8">
        {/* Título do Formulário - Topo */}
        <div className="max-w-4xl mx-auto mb-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 text-center">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  {form.title}
                </h1>
              </div>
              
              {/* Indicador de salvamento */}
              {isAuthenticated && (
                <div className="ml-4 flex items-center text-sm">
                  {saveStatus === 'saving' && (
                    <div className="flex items-center text-blue-600">
                      <Save className="w-4 h-4 mr-1 animate-pulse" />
                      <span>Salvando...</span>
                    </div>
                  )}
                  {saveStatus === 'saved' && (
                    <div className="flex items-center text-green-600">
                      <CheckCircle className="w-4 h-4 mr-1" />
                      <span>Salvo</span>
                    </div>
                  )}
                  {saveStatus === 'error' && (
                    <div className="flex items-center text-red-600">
                      <span>Erro ao salvar</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

          {/* Conteúdo Principal - Perguntas no Meio */}
          {!showSummary ? (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 lg:p-8 min-h-[400px] flex flex-col justify-center">
                {/* Pergunta Atual - Centralizada */}
                <div className="mb-6 sm:mb-8 text-center">
                  {currentField && (
                    <div className="animate-fade-in">
                      <FormField
                        field={currentField}
                        value={formData[currentField.id] || ''}
                        onChange={(value) => handleFieldChange(currentField.id, value)}
                        error={validation.getError(currentField.id)}
                        onValidate={handleFieldValidate}
                      />
                    </div>
                  )}
                </div>

                {/* Botões de Navegação */}
                <NavigationButtons
                  currentStep={currentStep}
                  totalSteps={totalSteps}
                  onPrevious={handlePrevious}
                  onNext={handleNext}
                  isNextDisabled={!currentField || !formData[currentField.id] || validation.hasError(currentField.id)}
                />

                {/* Barra de Progresso Minimalista */}
                <div className="mt-6 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
                    <span>Progresso</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-primary-600 h-2 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <FormSummary
              form={form}
              formData={formData}
              visibleFields={visibleFields}
              onBack={handleBackToForm}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
            />
          )}
      </main>
    </div>
  )
}