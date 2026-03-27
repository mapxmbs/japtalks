import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { FormField } from '../components/forms/FormField'
import { Form } from '../types/form'
import { formApi } from '../services/formApi'
import { useFormValidation } from '../hooks/useFormValidation'
import { useConditionalLogic } from '../hooks/useConditionalLogic'
import { LoadingOverlay } from '../components/ui/EnhancedLoading'
import { toast } from 'react-hot-toast'
import clsx from 'clsx'
import { DesignTokens, redirectTo, ApiError } from '@japhub/shared'
import { icons } from '../config/icons'
import {
  CheckCircle,
  ChevronLeft,
  AlertCircle,
  Home,
  Send,
  Cloud,
  CloudOff,
  Info,
} from 'lucide-react'

/** Estado de onde veio (ex.: sigla do estado na home) para "Voltar" retornar à tela correta */
type FormFillLocationState = { fromState?: string } | null

export const FormFill: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated } = useAuth()
  const fromState = (location.state as FormFillLocationState)?.fromState
  const backTo = fromState ? `/?state=${encodeURIComponent(fromState)}` : '/'

  /** Voltar: usa histórico do navegador quando veio da home (fromState), senão vai para home (ou /?state=XX) */
  const handleBack = () => {
    if (fromState != null) {
      navigate(-1)
    } else {
      navigate(backTo)
    }
  }

  const [form, setForm] = useState<Form | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [alreadySubmittedError, setAlreadySubmittedError] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [draftId, setDraftId] = useState<string | null>(null)

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const hasUnsavedChangesRef = useRef(false)
  const submitSectionRef = useRef<HTMLDivElement>(null)

  const conditionalLogic = useConditionalLogic(form?.formSchema.fields || [])
  const lastFormDataRef = useRef<string>('')

  useEffect(() => {
    if (!form) return
    const formDataStr = JSON.stringify(formData)
    if (formDataStr !== lastFormDataRef.current) {
      lastFormDataRef.current = formDataStr
      Object.keys(formData).forEach(fieldId => {
        conditionalLogic.updateFieldValue(fieldId, formData[fieldId])
      })
    }
  }, [formData, form])

  const visibleFields = useMemo(() => {
    if (!form) return []
    return conditionalLogic.visibleFields
  }, [form, conditionalLogic.visibleFields])

  const inputVisibleFields = useMemo(
    () => visibleFields.filter((f) => f.type !== 'header' && f.type !== 'display_image'),
    [visibleFields]
  )

  const validation = useFormValidation(inputVisibleFields)

  const saveDraft = useCallback(async (data: Record<string, any>) => {
    if (!form || !isAuthenticated) return
    try {
      setSaveStatus('saving')
      const processedData = { ...data }
      Object.keys(processedData).forEach(key => {
        const value = processedData[key]
        if (Array.isArray(value)) {
          processedData[key] = value.map(v =>
            v && typeof v === 'object' && v.id ? v.id : v
          )
        } else if (value && typeof value === 'object' && value.id) {
          processedData[key] = value.id
        }
      })
      const result = await formApi.saveDraft(form.id, processedData)
      if (result?.id) setDraftId(result.id)
      setSaveStatus('saved')
      hasUnsavedChangesRef.current = false
      setTimeout(() => setSaveStatus('idle'), 2000)
    } catch (err) {
      console.error('Erro ao salvar rascunho:', err)
      setSaveStatus('error')
    }
  }, [form, isAuthenticated])

  useEffect(() => {
    const loadForm = async () => {
      if (!id) return
      try {
        setIsLoading(true)
        const formDataRes = await formApi.getForm(id)
        setForm(formDataRes)
        if (formDataRes.formSchema.settings.requireAuthentication && !isAuthenticated) {
          toast.error('Este formulário requer login')
          redirectTo.login()
          return
        }

        // Buscar valores dos campos autoIncrement
        const autoIncrementFields = formDataRes.formSchema.fields.filter(
          (f) => f.properties?.autoIncrement
        )
        if (autoIncrementFields.length > 0) {
          const autoValues: Record<string, any> = {}
          await Promise.all(
            autoIncrementFields.map(async (f) => {
              const nextNum = await formApi.getNextSequence(formDataRes.id, f.id)
              if (nextNum !== null) {
                autoValues[f.id] = String(nextNum)
              }
            })
          )
          if (Object.keys(autoValues).length > 0) {
            setFormData((prev) => ({ ...prev, ...autoValues }))
          }
        }

        if (isAuthenticated) {
          try {
            const draft = await formApi.getDraft(id)
            if (draft?.id) setDraftId(draft.id)
          } catch {
            // rascunho não encontrado é normal
          }
        }
      } catch (err) {
        setError('Erro ao carregar formulário')
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }
    loadForm()
  }, [id, isAuthenticated, navigate])

  useEffect(() => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
    if (!form || !isAuthenticated || Object.keys(formData).length === 0) return
    hasUnsavedChangesRef.current = true
    saveTimeoutRef.current = setTimeout(() => {
      if (hasUnsavedChangesRef.current) saveDraft(formData)
    }, 2000)
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
    }
  }, [formData, form, isAuthenticated, saveDraft])

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }))
    conditionalLogic.applyConditionalActions(fieldId, value)
  }

  const handleFieldValidate = (fieldId: string, value: any) => {
    validation.validateFieldValue(fieldId, value)
  }

  const inputFields = inputVisibleFields

  const filledCount = useMemo(() => {
    return inputFields.filter(f => {
      const v = formData[f.id]
      if (v === undefined || v === null || v === '') return false
      if (Array.isArray(v) && v.length === 0) return false
      return true
    }).length
  }, [inputFields, formData])

  const requiredFields = useMemo(
    () => inputVisibleFields.filter((f) => f.required),
    [inputVisibleFields]
  )

  const allRequiredFilled = useMemo(() => {
    return requiredFields.every(f => {
      const v = formData[f.id]
      if (v === undefined || v === null || v === '') return false
      if (Array.isArray(v) && v.length === 0) return false
      return true
    })
  }, [requiredFields, formData])

  const progress = inputFields.length > 0 ? (filledCount / inputFields.length) * 100 : 0
  const canSubmit = inputFields.length > 0 && allRequiredFilled && validation.isValid

  const handleSubmit = async () => {
    if (!form || !canSubmit) return
    try {
      setIsSubmitting(true)
      const processedSubmissionData: Record<string, any> = {}
      for (const field of visibleFields) {
        if (field.type === 'header' || field.type === 'display_image') continue
        if (field.properties?.autoIncrement) continue
        processedSubmissionData[field.id] = formData[field.id] ?? ''
      }
      Object.keys(processedSubmissionData).forEach(key => {
        const value = processedSubmissionData[key]
        if (Array.isArray(value)) {
          const normalized = value.map(v =>
            v && typeof v === 'object' && v.id ? v.id : v
          )
          processedSubmissionData[key] = normalized
        } else if (value && typeof value === 'object' && value.id) {
          processedSubmissionData[key] = value.id
        }
      })
      const submissionData = {
        formId: form.id,
        submissionData: processedSubmissionData,
        submittedBy: user?.id || 'anonymous',
      }
      const result = await formApi.submitForm(submissionData)
      if (draftId && isAuthenticated) {
        try { await formApi.deleteDraft(form.id) } catch {}
      }
      toast.success('Formulário enviado com sucesso!')
      navigate('/success', {
        state: {
          formTitle: form.title,
          submissionId: result.id,
          submissionCreatedAt: result.createdAt,
          successPageTitle: form.formSchema.settings.successPageTitle,
          successMessage: form.formSchema.settings.successMessage,
          successPageDescription: form.formSchema.settings.successPageDescription,
          redirectUrl: form.formSchema.settings.redirectUrl,
        },
      })
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 409) {
        setAlreadySubmittedError(true)
        toast.error('Você já enviou este formulário anteriormente.', { duration: 6000 })
      } else if (err instanceof ApiError && err.validationErrors?.length) {
        const fieldMessages = err.validationErrors
          .map(e => e.message)
          .slice(0, 3)
          .join('\n')
        toast.error(fieldMessages, { duration: 6000 })
      } else {
        const msg = err instanceof ApiError ? err.userMessage : 'Erro ao enviar formulário'
        toast.error(msg)
      }
      console.error('Erro ao enviar formulário:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center font-sans">
        <div className="text-center">
          <img src={icons.logoJaphub} alt="JAPHub" className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin" aria-hidden />
          <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.primary, 'font-medium')}>
            Carregando
          </p>
        </div>
      </div>
    )
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4 font-sans">
        <div className="text-center max-w-md">
          <img src={icons.logoJaphub} alt="JAPHub" className="w-12 h-12 mx-auto mb-4 opacity-70" />
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-100">
            <AlertCircle className="w-8 h-8 text-accent-error" />
          </div>
          <h1 className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>
            Formulário não encontrado
          </h1>
          <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'mb-8')}>
            O formulário solicitado não existe ou não está mais disponível.
          </p>
          <button
            type="button"
            onClick={handleBack}
            className={clsx(
              DesignTokens.typography.label,
              'inline-flex items-center gap-2 rounded-lg bg-japhub-gray-dark px-5 py-2.5 text-white transition-colors hover:bg-black',
            )}
          >
            <Home className="w-4 h-4" />
            Voltar para Formulários
          </button>
        </div>
      </div>
    )
  }

  const BEM_ESTAR_PATTERN = /bem[\s\-]*estar/i
  const isSectorBemEstar = BEM_ESTAR_PATTERN.test(form.sector?.name ?? '') || BEM_ESTAR_PATTERN.test(form.title)

  if (isSectorBemEstar) {
    return (
      <div className="min-h-screen bg-japhub-gray-light font-sans antialiased">
        <header className="sticky top-0 z-50 bg-japhub-gray-dark text-white shadow-lg">
          <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center justify-center p-2 rounded-lg text-white/90 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              title="Voltar"
              aria-label="Voltar"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 min-w-0 flex-1 justify-center">
              <img src={icons.logoJaphub} alt="JAPHub" className="w-8 h-8 shrink-0 opacity-95" />
              <div className="min-w-0 text-center">
                <h1 className={clsx(DesignTokens.typography.pageSubtitle, 'truncate !text-white')}>{form.title}</h1>
                <p className={clsx(DesignTokens.typography.bodySmall, 'truncate !text-white/70')}>{form.sector?.name}</p>
              </div>
            </div>
            <div className="w-9" />
          </div>
        </header>
        <div className="flex items-center justify-center px-4 py-20">
          <div className="text-center max-w-md">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center mb-5 border border-amber-200">
              <AlertCircle className="w-8 h-8 text-amber-500" />
            </div>
            <h2 className={clsx(DesignTokens.typography.pageTitle, DesignTokens.japhub.text.primary, 'mb-3')}>
              Formulário em migração
            </h2>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'mb-8 leading-relaxed')}>
              Os formulários do <strong>Espaço Bem Estar</strong> ainda devem ser preenchidos pelo <strong>Jotform</strong>. Em breve estarão disponíveis aqui no JAPHub.
            </p>
            <button
              type="button"
              onClick={handleBack}
              className={clsx(
                DesignTokens.typography.label,
                'inline-flex items-center gap-2 rounded-lg bg-japhub-gray-dark px-5 py-2.5 text-white transition-colors hover:bg-black',
              )}
            >
              <Home className="w-4 h-4" />
              Voltar
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-japhub-gray-light font-sans antialiased">
      {/* Barra superior Japurá — escura com logo e título */}
      <header className="sticky top-0 z-50 bg-japhub-gray-dark text-white shadow-lg">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center justify-center p-2 rounded-lg text-white/90 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            title="Voltar"
            aria-label="Voltar"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 min-w-0 flex-1 justify-center">
            <img src={icons.logoJaphub} alt="JAPHub" className="w-8 h-8 shrink-0 opacity-95" />
            <div className="min-w-0 text-center">
              <h1 className={clsx(DesignTokens.typography.pageSubtitle, 'truncate !text-white')}>{form.title}</h1>
              {form.sector && (
                <p className={clsx(DesignTokens.typography.bodySmall, 'truncate !text-white/70')}>{form.sector.name}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 w-20 justify-end">
            {isAuthenticated && (
              <div className={clsx(DesignTokens.typography.bodySmall, '!text-white/90')}>
                {saveStatus === 'saving' && (
                  <div className="flex items-center gap-1.5 text-blue-200">
                    <Cloud className="w-4 h-4 animate-pulse" />
                    <span className="hidden sm:inline">Salvando</span>
                  </div>
                )}
                {saveStatus === 'saved' && (
                  <div className="flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Salvo</span>
                  </div>
                )}
                {saveStatus === 'error' && (
                  <div className="flex items-center gap-1.5 text-red-300">
                    <CloudOff className="w-4 h-4" />
                    <span className="hidden sm:inline">Erro</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        {/* Barra de progresso */}
        <div className="h-1 bg-white/10">
          <div
            className="h-full transition-all duration-500 ease-out bg-white/90"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <LoadingOverlay
        isVisible={isSubmitting}
        text="Enviando formulário..."
        variant="loading"
      />

      <main className="max-w-3xl mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-20">
        {alreadySubmittedError && (
          <div className="mb-4 rounded-xl border-2 border-amber-300 bg-amber-50 p-4 flex items-start gap-3 shadow-sm">
            <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-900">Você já enviou este formulário</p>
              <p className="text-sm text-amber-700 mt-1">
                Este formulário não permite múltiplas submissões. Se precisar enviar novamente, entre em contato com o responsável pelo formulário.
              </p>
            </div>
          </div>
        )}
        {/* Card do formulário — contraste claro: borda visível, sombra e cabeçalho definido */}
        <div className="rounded-xl border-2 border-japhub-gray-medium/40 bg-japhub-white shadow-md overflow-hidden">
          {/* Cabeçalho do formulário — fundo cinza claro para contraste com a área dos campos */}
          <div className="px-4 py-4 sm:px-6 sm:py-5 bg-japhub-gray-light border-b-2 border-japhub-gray-medium/30">
            <div className="flex items-start gap-3 sm:gap-4">
              <img
                src={icons.circuloJapurabilidade}
                alt=""
                className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 opacity-90"
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <h2 className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary)}>{form.title}</h2>
                {form.description && (
                  <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.primary, 'mt-1')}>
                    {form.description}
                  </p>
                )}
                <p className={clsx(DesignTokens.typography.label, DesignTokens.japhub.text.secondary, 'mt-2')}>
                  {filledCount} de {inputFields.length} campos preenchidos
                </p>
              </div>
            </div>
          </div>

          {/* Banner informativo (ex.: Ouvidoria, Bem-Estar) */}
          {form.formSchema?.settings?.sidebarDescription && (
            <div className="px-4 py-3 sm:px-6 sm:py-4 bg-blue-50 border-b-2 border-blue-100">
              <div className="flex gap-3">
                <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <p className={clsx(DesignTokens.typography.bodySmall, 'leading-relaxed !text-blue-800')}>
                  {form.formSchema.settings.sidebarDescription}
                </p>
              </div>
            </div>
          )}

          {/* Campos — divisor só entre blocos de pergunta; após cabeçalho sem linha; nova seção com faixa superior forte */}
          <div>
            {visibleFields.map((field, index) => {
              const prev = index > 0 ? visibleFields[index - 1] : null;
              const isHeader = field.type === 'header';
              const parts = ['px-4', 'sm:px-6', 'form-field', 'bg-japhub-white'];
              if (index > 0 && isHeader) {
                parts.push(
                  'border-t-[3px]',
                  'border-japhub-gray-dark',
                  'pt-6',
                  'pb-3',
                  'sm:pb-4'
                );
              } else if (index === 0 && isHeader) {
                parts.push('pt-3', 'pb-2');
              } else if (
                index > 0 &&
                !isHeader &&
                (prev?.type === 'header' || prev?.type === 'display_image')
              ) {
                parts.push('pt-5', 'pb-4', 'sm:pb-5');
              } else if (index > 0 && !isHeader && prev?.type !== 'header') {
                parts.push(
                  'border-t',
                  'border-japhub-gray-medium/25',
                  'pt-4',
                  'pb-4',
                  'sm:pt-5',
                  'sm:pb-5'
                );
              } else {
                parts.push('py-4', 'sm:py-5');
              }
              return (
                <div key={field.id} className={parts.join(' ')}>
                  <FormField
                    field={field}
                    formId={form.id}
                    value={formData[field.id] ?? ''}
                    onChange={(value) => handleFieldChange(field.id, value)}
                    error={validation.getError(field.id)}
                    onValidate={handleFieldValidate}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Bloco Revisar e enviar — mesmo contraste do card */}
        <div
          ref={submitSectionRef}
          className="mt-6 rounded-xl border-2 border-japhub-gray-medium/40 bg-japhub-white shadow-md overflow-hidden"
        >
          <div className="px-4 py-4 sm:px-6 sm:py-5 bg-japhub-gray-light border-b-2 border-japhub-gray-medium/30">
            <div className="flex items-center gap-3">
              <img src={icons.circuloJapurabilidade} alt="" className="w-8 h-8 shrink-0 opacity-80" aria-hidden />
              <div>
                <h3 className={clsx(DesignTokens.typography.pageSubtitle, DesignTokens.japhub.text.primary)}>Revisar e enviar</h3>
                <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'mt-0.5')}>
                  Confira as informações e envie o formulário.
                </p>
              </div>
            </div>
          </div>
          <div className="px-4 py-4 sm:px-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            {!canSubmit && !allRequiredFilled && (
              <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>
                Preencha os campos obrigatórios (*) para habilitar o envio.
              </p>
            )}
            <div className="flex gap-3 w-full sm:w-auto sm:ml-auto">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit || isSubmitting}
                className={clsx(
                  DesignTokens.typography.label,
                  'inline-flex min-h-[48px] w-full touch-manipulation items-center justify-center gap-2 rounded-lg bg-japhub-gray-dark px-6 py-3 font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:!bg-japhub-gray-medium disabled:opacity-50 sm:min-h-[44px] sm:w-auto sm:py-2.5',
                )}
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Enviar formulário
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
