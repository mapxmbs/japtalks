import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { X, User, Mail, Shield, Building } from 'lucide-react';
import { User as UserType, UserUpdateRequest } from '../../types/user';
import axios from 'axios';
import { buildApiUrl, getAuthHeaders } from '../../utils/apiConfig';

interface Department {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

interface UserEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserType | null;
  onSubmit: (userId: string, data: UserUpdateRequest) => void;
}

export const UserEditModal: React.FC<UserEditModalProps> = ({
  isOpen,
  onClose,
  user,
  onSubmit
}) => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch
  } = useForm<UserUpdateRequest>();

  const showPasswordField = watch('changePassword');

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

  useEffect(() => {
    if (user && isOpen) {
      reset({
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department || '',
        isActive: user.isActive
      });
    }
  }, [user, isOpen, reset]);

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFormSubmit = (data: UserUpdateRequest) => {
    if (user) {
      // Remover campos de controle do formulário antes de enviar
      const { changePassword, ...updateData } = data;
      if (!changePassword) {
        delete updateData.newPassword;
      }
      onSubmit(user.id, updateData);
    }
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-japhub-text">Editar Usuário</h3>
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

          {/* Status */}
          <div>
            <label className="flex items-center space-x-3">
              <input
                {...register('isActive')}
                type="checkbox"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-700">
                Usuário ativo
              </span>
            </label>
            <p className="text-xs text-gray-500 mt-1">
              Usuários inativos não podem fazer login no sistema
            </p>
          </div>

          {/* Alterar senha */}
          <div>
            <label className="flex items-center space-x-3">
              <input
                {...register('changePassword')}
                type="checkbox"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-700">
                Alterar senha
              </span>
            </label>
          </div>

          {/* Nova senha (condicional) */}
          {showPasswordField && (
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-2">
                Nova Senha *
              </label>
              <div className="relative">
                <input
                  {...register('newPassword', {
                    minLength: {
                      value: 6,
                      message: 'Senha deve ter pelo menos 6 caracteres'
                    }
                  })}
                  type="password"
                  className="input input-md w-full"
                  placeholder="Digite a nova senha"
                />
              </div>
              {errors.newPassword && (
                <p className="mt-1 text-sm text-red-600">{errors.newPassword.message}</p>
              )}
            </div>
          )}

          {/* Informações do usuário */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-japhub-text mb-2">Informações:</h4>
            <div className="text-xs text-gray-600 space-y-1">
              <p><strong>ID:</strong> {user.id}</p>
              <p><strong>Criado em:</strong> {new Date(user.createdAt).toLocaleDateString('pt-BR')}</p>
              <p><strong>Última atualização:</strong> {new Date(user.updatedAt).toLocaleDateString('pt-BR')}</p>
            </div>
          </div>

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
              Salvar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
