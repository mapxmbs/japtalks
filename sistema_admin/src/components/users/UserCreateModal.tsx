import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X, User, Mail, Lock, Shield, Building, AlertCircle } from 'lucide-react';
import { UserCreateRequest } from '../../types/user';
import axios from 'axios';
import { buildApiUrl, getAuthHeaders } from '../../utils/apiConfig';

interface UserCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: UserCreateRequest) => void;
}

interface Department {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export const UserCreateModal: React.FC<UserCreateModalProps> = ({
  isOpen,
  onClose,
  onSubmit
}) => {
  const [isPendingGoogleAuth, setIsPendingGoogleAuth] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<UserCreateRequest>();

  // Carregar departamentos quando o modal abrir
  useEffect(() => {
    if (isOpen) {
      loadDepartments();
    }
  }, [isOpen]);

  const loadDepartments = async () => {
    try {
      setIsLoadingDepartments(true);
      const response = await axios.get(buildApiUrl('/cost-centers/departments'), {
        headers: getAuthHeaders(),
      });
      
      if (response.data.success) {
        // Filtrar apenas departamentos ativos e ordenar por nome
        const activeDepartments = response.data.data
          .filter((dept: Department) => dept.isActive)
          .sort((a: Department, b: Department) => a.name.localeCompare(b.name));
        setDepartments(activeDepartments);
      }
    } catch (error) {
      console.error('Erro ao carregar departamentos:', error);
      // Não mostrar erro ao usuário, apenas deixar campo vazio
      setDepartments([]);
    } finally {
      setIsLoadingDepartments(false);
    }
  };

  const handleClose = () => {
    setIsPendingGoogleAuth(false);
    reset();
    onClose();
  };

  const handleFormSubmit = (data: UserCreateRequest) => {
    const submitData: UserCreateRequest = {
      ...data,
      isPendingGoogleAuth: isPendingGoogleAuth
    };
    
    // Se for usuário pendente, não enviar senha
    if (isPendingGoogleAuth) {
      delete submitData.password;
    }
    
    onSubmit(submitData);
    reset();
    setIsPendingGoogleAuth(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-japhub-text">Criar Novo Usuário</h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-4">
          {/* Nome */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Nome Completo *
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                {...register('name', {
                  required: 'Nome é obrigatório',
                  minLength: {
                    value: 2,
                    message: 'Nome deve ter pelo menos 2 caracteres'
                  }
                })}
                type="text"
                className="pl-10 input input-md w-full"
                placeholder="Digite o nome completo"
              />
            </div>
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              E-mail *
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                {...register('email', {
                  required: 'E-mail é obrigatório',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'E-mail inválido'
                  }
                })}
                type="email"
                className="pl-10 input input-md w-full"
                placeholder="Digite o e-mail"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>

          {/* Checkbox para usuário pendente */}
          <div className="flex items-start space-x-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <input
              type="checkbox"
              id="isPendingGoogleAuth"
              checked={isPendingGoogleAuth}
              onChange={(e) => setIsPendingGoogleAuth(e.target.checked)}
              className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <div className="flex-1">
              <label htmlFor="isPendingGoogleAuth" className="text-sm font-medium text-japhub-text cursor-pointer">
                Criar usuário pendente de autenticação Google
              </label>
              <p className="text-xs text-gray-600 mt-1">
                Marque esta opção para criar um usuário que ainda não autenticou pelo Google. 
                O usuário poderá fazer login normalmente quando autenticar pela primeira vez, 
                e todas as permissões atribuídas serão preservadas.
              </p>
            </div>
          </div>

          {/* Senha */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Senha {!isPendingGoogleAuth && '*'}
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                {...register('password', {
                  required: !isPendingGoogleAuth ? 'Senha é obrigatória' : false,
                  minLength: !isPendingGoogleAuth ? {
                    value: 6,
                    message: 'Senha deve ter pelo menos 6 caracteres'
                  } : undefined,
                  validate: (value) => {
                    if (!isPendingGoogleAuth && !value) {
                      return 'Senha é obrigatória';
                    }
                    if (!isPendingGoogleAuth && value && value.length < 6) {
                      return 'Senha deve ter pelo menos 6 caracteres';
                    }
                    return true;
                  }
                })}
                type="password"
                disabled={isPendingGoogleAuth}
                className={`pl-10 input input-md w-full ${isPendingGoogleAuth ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                placeholder={isPendingGoogleAuth ? 'Não necessário para usuário pendente' : 'Digite a senha'}
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
            )}
            {isPendingGoogleAuth && (
              <p className="mt-1 text-xs text-blue-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Senha não será necessária. O usuário fará login pelo Google.
              </p>
            )}
          </div>

          {/* Role */}
          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
              Função *
            </label>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <select
                {...register('role', {
                  required: 'Função é obrigatória'
                })}
                className="pl-10 input input-md w-full"
              >
                <option value="">Selecione uma função</option>
                <option value="admin">Administrador (acesso ao System Admin)</option>
                <option value="user">Usuário</option>
              </select>
            </div>
            {errors.role && (
              <p className="mt-1 text-sm text-red-600">{errors.role.message}</p>
            )}
          </div>

          {/* Departamento */}
          <div>
            <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-2">
              Departamento
            </label>
            <div className="relative">
              <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 z-10" />
              <select
                {...register('department')}
                className="pl-10 input input-md w-full"
                disabled={isLoadingDepartments}
              >
                <option value="">Selecione um departamento (opcional)</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
            {isLoadingDepartments && (
              <p className="mt-1 text-xs text-gray-500">Carregando departamentos...</p>
            )}
            {!isLoadingDepartments && departments.length === 0 && (
              <p className="mt-1 text-xs text-gray-500">Nenhum departamento disponível</p>
            )}
          </div>

          {/* Descrição das funções */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-japhub-text mb-2">Descrição das Funções:</h4>
            <ul className="text-xs text-gray-600 space-y-1">
              <li><strong>Administrador:</strong> Acesso total ao sistema</li>
              <li><strong>Usuário:</strong> Acesso padrão ao sistema</li>
            </ul>
          </div>

          {/* Informação sobre usuários pendentes */}
          {isPendingGoogleAuth && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Usuário Pendente de Autenticação Google
                  </h4>
                  <p className="text-xs text-blue-800">
                    Este usuário será criado sem senha e aguardará autenticação pelo Google. 
                    Quando o usuário fizer login pela primeira vez, todas as permissões atribuídas 
                    serão automaticamente preservadas.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-outline btn-md"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-md"
            >
              Criar Usuário
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};






























