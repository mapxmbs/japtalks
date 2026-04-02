import React, { useState } from 'react'
import clsx from 'clsx'
import { useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle, Home, ExternalLink, FileDown } from 'lucide-react'
import { DesignTokens } from '@japhub/shared'
import { AppLayout } from '../components/layout/AppLayout'
import { useAuth } from '../contexts/AuthContext'
import { formApi } from '../services/formApi'
import { generateSubmissionPdf } from '../utils/submissionPdf'
import { icons } from '../config/icons'
import toast from 'react-hot-toast'

interface SuccessState {
  formTitle?: string
  submissionId?: string
  submissionCreatedAt?: string
  successPageTitle?: string
  successMessage?: string
  successPageDescription?: string
  redirectUrl?: string
}

export const Success: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  
  const {
    formTitle,
    submissionId,
    submissionCreatedAt,
    successPageTitle,
    successMessage,
    successPageDescription,
    redirectUrl,
  } = (location.state as SuccessState) || {}

  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const createdAtFormatted = submissionCreatedAt
    ? new Date(submissionCreatedAt).toLocaleString('pt-BR')
    : new Date().toLocaleString('pt-BR')

  const title = successPageTitle || 'Formulário Enviado com Sucesso!'
  const message = successMessage || successPageDescription || 'Obrigado por enviar o formulário.'

  const handleDownloadPdf = async () => {
    if (!submissionId) {
      toast.error('ID da submissão não disponível')
      return
    }
    setDownloadingPdf(true)
    try {
      const submission = await formApi.getSubmission(submissionId)
      let formFields: Array<{ id: string; label: string; type?: string; subFields?: Array<{ id: string; label: string }> }> = []
      try {
        const form = await formApi.getForm(submission.formId)
        formFields = form?.formSchema?.fields?.map((f) => ({
          id: f.id,
          label: f.label || f.id,
          type: f.type,
          subFields: f.properties?.subFields?.map((sf) => ({ id: sf.id, label: sf.label })),
        })) ?? []
      } catch (_) {}
      const logoUrl =
        typeof window !== 'undefined'
          ? (icons.logoJaphub.startsWith('http') ? icons.logoJaphub : `${window.location.origin}${icons.logoJaphub}`)
          : undefined
      const textureUrl =
        typeof window !== 'undefined'
          ? (icons.circuloJapurabilidade.startsWith('http')
              ? icons.circuloJapurabilidade
              : `${window.location.origin}${icons.circuloJapurabilidade}`)
          : undefined
      await generateSubmissionPdf(submission, { logoUrl, textureUrl, formFields })
      toast.success('PDF baixado com sucesso')
    } catch (err) {
      console.error(err)
      toast.error('Não foi possível gerar o PDF. Tente novamente.')
    } finally {
      setDownloadingPdf(false)
    }
  }

  return (
    <AppLayout
      headerTitle="Envio Concluído"
      headerSubtitle="Formulários"
    >
      <div className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-2xl w-full">
          <div className={clsx(DesignTokens.card.base, DesignTokens.card.paddingLarge, 'text-center')}>
            <div className={clsx(DesignTokens.projectOverview.emptyScope, 'w-20 h-20 mx-auto mb-6 flex items-center justify-center !bg-emerald-50')}>
              <CheckCircle className="w-12 h-12 text-emerald-600" />
            </div>

            <h1 className={clsx(DesignTokens.typography.pageTitle, 'mb-4')}>
              {title}
            </h1>

            <p className={clsx(DesignTokens.typography.bodySecondary, 'mb-6')}>
              {message}
            </p>

            {formTitle && (
              <div className={clsx(DesignTokens.bg.secondary, 'rounded-xl p-4 mb-6')}>
                <h3 className={clsx(DesignTokens.typography.label, 'mb-2 text-left')}>
                  Detalhes da Submissão
                </h3>
                <div className={clsx(DesignTokens.typography.bodySmall, 'space-y-1 text-left')}>
                  <p><strong>Formulário:</strong> {formTitle}</p>
                  {submissionId && (
                    <p><strong>ID da Submissão:</strong> {submissionId}</p>
                  )}
                  <p><strong>Data de Envio:</strong> {createdAtFormatted}</p>
                </div>
              </div>
            )}

            {redirectUrl && (
              <div className={clsx(DesignTokens.card.base, 'border-0 bg-blue-50 p-4 mb-6')}>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mb-2 !text-blue-800')}>
                  Você pode acessar o link abaixo quando quiser.
                </p>
                <a
                  href={redirectUrl}
                  className={clsx(
                    DesignTokens.typography.label,
                    'inline-flex items-center gap-1.5 text-blue-600 transition-colors hover:text-blue-800',
                  )}
                >
                  Ir para o link
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {submissionId && (
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className={clsx(DesignTokens.button.secondary, 'disabled:cursor-not-allowed disabled:opacity-60')}
                >
                  <FileDown className="w-5 h-5" />
                  <span>{downloadingPdf ? 'Gerando PDF…' : 'Baixar PDF'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/')}
                className={DesignTokens.button.primary}
                title="Voltar para Formulários"
                aria-label="Voltar para Formulários"
              >
                <Home className="w-5 h-5" />
                <span>Voltar</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
