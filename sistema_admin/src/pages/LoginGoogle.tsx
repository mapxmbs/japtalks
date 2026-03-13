import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import GoogleLogin from '../components/auth/GoogleLogin'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useAuth } from '../contexts/AuthContext'

const LoginGoogle: React.FC = () => {
  const [error, setError] = useState<string>('')
  const navigate = useNavigate()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { user, isLoading } = useAuth()

  const handleLoginSuccess = async (user: any) => {
    console.log('Login realizado com sucesso:', user)
    setError('')
    
    // Aguardar um momento para o AuthContext ser atualizado
    setTimeout(() => {
      // Redirecionar para a página principal
      navigate('/dashboard')
    }, 100)
  }

  const handleLoginError = (errorMessage: string) => {
    setError(errorMessage)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Entrar no JAPHub
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Use sua conta Google Workspace para acessar
          </p>
        </div>

        <Card className="p-8">
          <div className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                {error}
              </div>
            )}

            <div className="text-center">
              <GoogleLogin
                onSuccess={handleLoginSuccess}
                onError={handleLoginError}
                className="mb-4"
              />
            </div>

            <div className="text-center text-sm text-gray-500">
              <p>
                Apenas contas @japura.com.br são permitidas
              </p>
            </div>

            <div className="text-center">
              <Button
                variant="ghost"
                onClick={() => navigate('/')}
                className="p-2"
                title="Voltar para o início"
                aria-label="Voltar para o início"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2} />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default LoginGoogle
