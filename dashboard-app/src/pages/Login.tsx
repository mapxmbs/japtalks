import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { GoogleAuth } from '../components/auth/GoogleAuth'
import { Loading } from '../components/ui/Loading'
import { PageTransition } from '../components/ui'

export const Login: React.FC = () => {
  const { user, isLoading, loginWithGoogle } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate('/')
    }
  }, [user, navigate])

  if (isLoading) {
    return <Loading />
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-gradient-to-br from-japhub-gray-light via-white to-japhub-gray-light flex items-center justify-center p-4">
        <div className="w-full max-w-md">
        {/* Card de Login Moderno */}
        <div className="card-elevated p-8 space-y-6 animate-fade-in">
          {/* Logo e Título */}
          <div className="text-center space-y-4">
            <div className="w-20 h-20 mx-auto bg-japhub-gray-dark rounded-2xl flex items-center justify-center shadow-lg">
              <img 
                src="/logo-japura.png" 
                alt="Japurá" 
                className="w-12 h-12 object-contain" 
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-japhub-black">Bem-vindo</h1>
              <p className="text-japhub-gray-medium mt-2">Acesso ao Dashboard JAPForm</p>
            </div>
          </div>

          {/* Google Auth */}
          <div className="space-y-4">
            <GoogleAuth onSuccess={() => navigate('/')} />
            
            {/* Divisor */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-japhub-gray-medium">
                  Acesso seguro com Google Workspace
                </span>
              </div>
            </div>

            {/* Info */}
            <div className="text-center">
              <p className="text-xs text-japhub-gray-medium">
                Apenas contas @japura.com.br são autorizadas
              </p>
            </div>
          </div>
        </div>
      </div>
      </div>
    </PageTransition>
  )
}
