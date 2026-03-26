import React, { useState } from 'react'
import clsx from 'clsx'
import { useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle, Home, ExternalLink, FileDown } from 'lucide-react'
import { DesignTokens } from '@japhub/shared'
import { Header } from '../components/layout/Header'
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
    <div className="min-h-screen bg-japhub-gray-light">
      <Header user={user} isAuthenticated={isAuthenticated} />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <div className="w-20 h-20 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-success-600" />
            </div>

            <h1 className={clsx(DesignTokens.typography.pageTitle, DesignTokens.japhub.text.primary, 'mb-4')}>
              {title}
            </h1>

            <p className={clsx(DesignTokens.typography.body, DesignTokens.japhub.text.secondary, 'mb-6')}>
              {message}
            </p>

            {formTitle && (
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2 text-left')}>
                  Detalhes da Submissão
                </h3>
                <div className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'space-y-1 text-left')}>
                  <p><strong>Formulário:</strong> {formTitle}</p>
                  {submissionId && (
                    <p><strong>ID da Submissão:</strong> {submissionId}</p>
                  )}
                  <p><strong>Data de Envio:</strong> {createdAtFormatted}</p>
                </div>
              </div>
            )}

            {redirectUrl && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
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

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {submissionId && (
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className={clsx(
                    DesignTokens.button.primary,
                    'rounded-lg bg-gray-700 hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60',
                  )}
                >
                  <FileDown className="w-5 h-5" />
                  <span>{downloadingPdf ? 'Gerando PDF…' : 'Baixar PDF'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/')}
                className={clsx(
                  DesignTokens.button.primary,
                  'rounded-lg bg-primary-500 p-3 hover:bg-primary-600',
                )}
                title="Voltar para Formulários"
                aria-label="Voltar para Formulários"
              >
                <Home className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
