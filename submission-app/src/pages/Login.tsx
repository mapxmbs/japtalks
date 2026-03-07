import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuth } from '../contexts/AuthContext'
import { GoogleAuth } from '../components/auth/GoogleAuth'
import { Loading } from '../components/layout/Loading'
import { icons } from '../config/icons'
import toast from 'react-hot-toast'

interface LoginFormData {
  email: string
  password: string
}

export const Login: React.FC = () => {
  const { user, isLoading, login } = useAuth()
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginFormData>()

  useEffect(() => {
    if (user) {
      navigate('/')
    }
  }, [user, navigate])

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsSubmitting(true)
      await login(data.email, data.password)
      toast.success('Login realizado com sucesso!')
      navigate('/')
    } catch (error: any) {
      toast.error(error.message || 'Erro ao fazer login')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return <Loading />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-neutral-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Card de Login Moderno */}
        <div className="card-elevated p-8 space-y-6 animate-fade-in">
          {/* Logo e Título */}
          <div className="text-center space-y-4">
            <div className="w-20 h-20 mx-auto bg-japhub-gray-dark rounded-2xl flex items-center justify-center shadow-lg overflow-hidden">
              <img
                src={icons.logoJapuraHorizontal}
                alt="Japurá"
                className="w-full max-w-[120px] h-10 object-contain object-center"
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-neutral-900">Bem-vindo</h1>
              <p className="text-neutral-600 mt-2">Entre para acessar os formulários</p>
            </div>
          </div>

          {/* Formulário */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="email" className="form-label">E-mail</label>
              <input
                {...register('email', {
                  required: 'E-mail é obrigatório',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'E-mail inválido'
                  }
                })}
                type="email"
                className="input"
                placeholder="seu@email.com"
              />
              {errors.email && (
                <p className="form-error">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="form-label">Senha</label>
              <input
                {...register('password', {
                  required: 'Senha é obrigatória',
                  minLength: {
                    value: 6,
                    message: 'Senha deve ter pelo menos 6 caracteres'
                  }
                })}
                type="password"
                className="input"
                placeholder="••••••••"
              />
              {errors.password && (
                <p className="form-error">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full py-3 text-base"
            >
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          {/* Divisor */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-200"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-neutral-500">ou</span>
            </div>
          </div>

          {/* Google Auth */}
          <div className="text-center">
            <GoogleAuth onSuccess={() => navigate('/')} />
          </div>

          {/* Credenciais de teste */}
          <div className="text-center p-4 bg-neutral-50 rounded-lg border border-neutral-200">
            <p className="text-xs text-neutral-600">
              <strong className="text-neutral-900">Credenciais de teste:</strong><br />
              E-mail: admin@japura.com.br<br />
              Senha: admin123
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
