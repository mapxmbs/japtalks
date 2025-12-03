import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle, ArrowLeft, Home } from 'lucide-react'
import { Header } from '../components/layout/Header'
import { useAuth } from '../contexts/AuthContext'

export const Success: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  
  const { formTitle, submissionId } = location.state || {}

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={user} isAuthenticated={isAuthenticated} />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            {/* Ícone de Sucesso */}
            <div className="w-20 h-20 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-success-600" />
            </div>

            {/* Título */}
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Formulário Enviado com Sucesso!
            </h1>

            {/* Descrição */}
            <p className="text-lg text-gray-600 mb-6">
              Obrigado por enviar o formulário. Sua submissão foi recebida e será processada em breve.
            </p>

            {/* Detalhes da Submissão */}
            {formTitle && (
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-gray-900 mb-2">Detalhes da Submissão</h3>
                <div className="text-sm text-gray-600 space-y-1">
                  <p><strong>Formulário:</strong> {formTitle}</p>
                  {submissionId && (
                    <p><strong>ID da Submissão:</strong> {submissionId}</p>
                  )}
                  <p><strong>Data de Envio:</strong> {new Date().toLocaleString('pt-BR')}</p>
                  <p><strong>Status:</strong> <span className="text-yellow-600 font-medium">Pendente de Aprovação</span></p>
                </div>
              </div>
            )}

            {/* Informações Adicionais */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-blue-900 mb-2">Próximos Passos</h3>
              <ul className="text-sm text-blue-800 text-left space-y-1">
                <li>• Sua submissão será revisada por um administrador</li>
                <li>• Você receberá uma notificação quando for aprovada ou rejeitada</li>
                <li>• O processo geralmente leva de 1 a 3 dias úteis</li>
                <li>• Em caso de dúvidas, entre em contato com o administrador</li>
              </ul>
            </div>

            {/* Botões de Ação */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/')}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-all duration-200"
              >
                <Home className="w-5 h-5" />
                <span>Voltar para Formulários</span>
              </button>

              <button
                onClick={() => navigate(-1)}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-all duration-200"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Voltar</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}