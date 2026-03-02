import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle, ArrowLeft, Home, ExternalLink } from 'lucide-react'
import { Header } from '../components/layout/Header'
import { useAuth } from '../contexts/AuthContext'

interface SuccessState {
  formTitle?: string
  submissionId?: string
  successPageTitle?: string
  successMessage?: string
  successPageDescription?: string
  redirectUrl?: string
}

const REDIRECT_DELAY_SECONDS = 5

export const Success: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const [countdown, setCountdown] = useState(REDIRECT_DELAY_SECONDS)
  
  const {
    formTitle,
    submissionId,
    successPageTitle,
    successMessage,
    successPageDescription,
    redirectUrl,
  } = (location.state as SuccessState) || {}

  const title = successPageTitle || 'Formulário Enviado com Sucesso!'
  const message = successMessage || successPageDescription || 'Obrigado por enviar o formulário.'

  useEffect(() => {
    if (!redirectUrl) return

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          window.location.href = redirectUrl
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [redirectUrl])

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={user} isAuthenticated={isAuthenticated} />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <div className="w-20 h-20 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-success-600" />
            </div>

            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {title}
            </h1>

            <p className="text-lg text-gray-600 mb-6">
              {message}
            </p>

            {formTitle && (
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-gray-900 mb-2">Detalhes da Submissão</h3>
                <div className="text-sm text-gray-600 space-y-1">
                  <p><strong>Formulário:</strong> {formTitle}</p>
                  {submissionId && (
                    <p><strong>ID da Submissão:</strong> {submissionId}</p>
                  )}
                  <p><strong>Data de Envio:</strong> {new Date().toLocaleString('pt-BR')}</p>
                </div>
              </div>
            )}

            {redirectUrl && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-blue-800">
                  Você será redirecionado em <strong>{countdown}</strong> segundo{countdown !== 1 ? 's' : ''}...
                </p>
                <a
                  href={redirectUrl}
                  className="inline-flex items-center gap-1.5 mt-2 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
                >
                  Ir agora
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/')}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all duration-200"
              >
                <Home className="w-5 h-5" />
                <span>Voltar para Formulários</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
