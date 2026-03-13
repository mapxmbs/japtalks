import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { LoadingSpinner } from '@japhub/shared';
import toast from 'react-hot-toast';

interface LoginFormData {
  email: string;
  password: string;
}

export const Login: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const from = location.state?.from?.pathname || '/dashboard';

  // Redirecionar usuários já logados
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>();

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data.email, data.password);
      toast.success('Login realizado com sucesso!');
      // Redirecionar para dashboard após login bem-sucedido
      navigate('/dashboard', { replace: true });
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Erro ao fazer login');
    }
  };

  return (
    <div className="page-layout bg-japhub-gray-light center-content py-3rem sm:px-1.5rem lg:px-2rem">
      {/* Container centralizado com max-width */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="center-horizontal">
          <div className="h-3rem w-3rem bg-japhub-gray-dark rounded-lg center-content">
            <span className="text-white font-bold text-xl">JP</span>
          </div>
        </div>
        <h2 className="mt-1.5rem text-center text-3xl font-bold text-gray-900">
          JAPHub
        </h2>
        <p className="mt-0.5rem text-center text-sm text-gray-600">
          Plataforma Digital Interna da Japurá Pneus
        </p>
      </div>

      <div className="mt-2rem sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-2rem px-1rem shadow sm:rounded-lg sm:px-2.5rem">
          <form className="flex-layout flex-col spacing-lg" onSubmit={handleSubmit(onSubmit)}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                E-mail
              </label>
              <div className="mt-0.25rem relative">
                <div className="absolute inset-y-0 left-0 pl-0.75rem center-vertical pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  {...register('email', {
                    required: 'E-mail é obrigatório',
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: 'E-mail inválido',
                    },
                  })}
                  type="email"
                  autoComplete="email"
                  className="appearance-none block w-full pl-2.5rem pr-0.75rem py-0.5rem border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-japhub-gray-dark focus:border-japhub-gray-dark sm:text-sm"
                  placeholder="seu@email.com"
                />
              </div>
              {errors.email && (
                <p className="mt-0.25rem text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Senha
              </label>
              <div className="mt-0.25rem relative">
                <div className="absolute inset-y-0 left-0 pl-0.75rem center-vertical pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  {...register('password', {
                    required: 'Senha é obrigatória',
                    minLength: {
                      value: 6,
                      message: 'Senha deve ter pelo menos 6 caracteres',
                    },
                  })}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="appearance-none block w-full pl-2.5rem pr-2.5rem py-0.5rem border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-japhub-gray-dark focus:border-japhub-gray-dark sm:text-sm"
                  placeholder="Sua senha"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-0.75rem center-vertical"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-0.25rem text-sm text-red-600">{errors.password.message}</p>
              )}
            </div>

            <div className="flex-layout items-center justify-between">
              <div className="flex-layout items-center spacing-sm">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-1rem w-1rem text-japhub-gray-dark focus:ring-japhub-gray-dark border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="block text-sm text-gray-900">
                  Lembrar de mim
                </label>
              </div>

              <div className="text-sm">
                <button className="font-medium text-japhub-gray-dark hover:text-japhub-black">
                  Esqueceu a senha?
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full center-horizontal py-0.5rem px-1rem border border-transparent text-sm font-medium rounded-md text-white bg-japhub-gray-dark hover:bg-japhub-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-japhub-gray-dark disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  'Entrar'
                )}
              </button>
            </div>

            <div className="mt-1rem">
              <button
                type="button"
                onClick={() => navigate('/login-google')}
                className="w-full center-horizontal py-0.5rem px-1rem border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-japhub-gray-dark"
              >
                🔐 Entrar com Google
              </button>
            </div>
          </form>

          <div className="mt-1.5rem">
            <div className="relative">
              <div className="absolute inset-0 center-vertical">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative center-horizontal text-sm">
                <span className="px-0.5rem bg-white text-gray-500">Credenciais padrão</span>
              </div>
            </div>

            <div className="mt-1rem text-center text-sm text-gray-600 flex-layout flex-col spacing-xs">
              <p>E-mail: admin@japura.com.br</p>
              <p>Senha: admin123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
