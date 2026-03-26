import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X, User, Mail, Lock, Shield, Building, AlertCircle } from 'lucide-react';
import { UserCreateRequest } from '../../types/user';
import axios from 'axios';
import { buildApiUrl, getAuthHeaders } from '../../utils/apiConfig';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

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
    <div className={DesignTokens.modal.overlay}>
      <div className={clsx(DesignTokens.modal.container, '!max-w-md')}>
        {/* Header */}
        <div className={clsx(DesignTokens.modal.header, 'flex items-center justify-between border-b border-zinc-200/70')}>
          <h3 className={DesignTokens.typography.modalTitle}>Criar Novo Usuário</h3>
          <button
            onClick={handleClose}
            className={DesignTokens.button.icon}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(handleFormSubmit)} className={clsx(DesignTokens.modal.body, 'space-y-4')}>
          {/* Nome */}
          <div>
            <label htmlFor="name" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
              Nome Completo *
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4" />
              <input
                {...register('name', {
                  required: 'Nome é obrigatório',
                  minLength: {
                    value: 2,
                    message: 'Nome deve ter pelo menos 2 caracteres'
                  }
                })}
                type="text"
                className={clsx(DesignTokens.japhub.form.control, 'pl-10')}
                placeholder="Digite o nome completo"
              />
            </div>
            {errors.name && (
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall, '!text-red-600')}>{errors.name.message}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
              E-mail *
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4" />
              <input
                {...register('email', {
                  required: 'E-mail é obrigatório',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'E-mail inválido'
                  }
                })}
                type="email"
                className={clsx(DesignTokens.japhub.form.control, 'pl-10')}
                placeholder="Digite o e-mail"
              />
            </div>
            {errors.email && (
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall, '!text-red-600')}>{errors.email.message}</p>
            )}
          </div>

          {/* Checkbox para usuário pendente */}
          <div className="flex items-start space-x-3 p-4 bg-zinc-50 border border-zinc-200 rounded-lg">
            <input
              type="checkbox"
              id="isPendingGoogleAuth"
              checked={isPendingGoogleAuth}
              onChange={(e) => setIsPendingGoogleAuth(e.target.checked)}
              className="mt-1 h-4 w-4 text-japhub-gray-dark focus-visible:ring-zinc-900/20 border-zinc-300 rounded"
            />
            <div className="flex-1">
              <label htmlFor="isPendingGoogleAuth" className="text-sm font-medium text-japhub-text cursor-pointer">
                Criar usuário pendente de autenticação Google
              </label>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                Marque esta opção para criar um usuário que ainda não autenticou pelo Google. 
                O usuário poderá fazer login normalmente quando autenticar pela primeira vez, 
                e todas as permissões atribuídas serão preservadas.
              </p>
            </div>
          </div>

          {/* Senha */}
          <div>
            <label htmlFor="password" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
              Senha {!isPendingGoogleAuth && '*'}
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4" />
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
                className={clsx(DesignTokens.japhub.form.control, 'pl-10', isPendingGoogleAuth && 'bg-zinc-100 cursor-not-allowed')}
                placeholder={isPendingGoogleAuth ? 'Não necessário para usuário pendente' : 'Digite a senha'}
              />
            </div>
            {errors.password && (
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall, '!text-red-600')}>{errors.password.message}</p>
            )}
            {isPendingGoogleAuth && (
              <p className="mt-1 text-sm text-zinc-700 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Senha não será necessária. O usuário fará login pelo Google.
              </p>
            )}
          </div>

          {/* Role */}
          <div>
            <label htmlFor="role" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
              Função *
            </label>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4" />
              <select
                {...register('role', {
                  required: 'Função é obrigatória'
                })}
                className={clsx(DesignTokens.japhub.form.control, 'pl-10')}
              >
                <option value="">Selecione uma função</option>
                <option value="admin">Administrador (acesso ao System Admin)</option>
                <option value="user">Usuário</option>
              </select>
            </div>
            {errors.role && (
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall, '!text-red-600')}>{errors.role.message}</p>
            )}
          </div>

          {/* Departamento */}
          <div>
            <label htmlFor="department" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
              Departamento
            </label>
            <div className="relative">
              <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4 z-10" />
              <select
                {...register('department')}
                className={clsx(DesignTokens.japhub.form.control, 'pl-10')}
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
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>Carregando departamentos...</p>
            )}
            {!isLoadingDepartments && departments.length === 0 && (
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>Nenhum departamento disponível</p>
            )}
          </div>

          {/* Descrição das funções */}
          <div className={clsx('p-4', DesignTokens.border.radiusSmall, 'bg-zinc-50')}>
            <h4 className={clsx(DesignTokens.typography.label, 'mb-2')}>Descrição das Funções:</h4>
            <ul className={clsx(DesignTokens.typography.bodySmall, 'space-y-1')}>
              <li><strong>Administrador:</strong> Acesso total ao sistema</li>
              <li><strong>Usuário:</strong> Acesso padrão ao sistema</li>
            </ul>
          </div>

          {/* Informação sobre usuários pendentes */}
          {isPendingGoogleAuth && (
            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-zinc-700 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-zinc-900 mb-1">
                    Usuário Pendente de Autenticação Google
                  </h4>
                  <p className="text-sm text-zinc-800">
                    Este usuário será criado sem senha e aguardará autenticação pelo Google. 
                    Quando o usuário fizer login pela primeira vez, todas as permissões atribuídas 
                    serão automaticamente preservadas.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className={clsx(DesignTokens.modal.footer, '!bg-transparent !border-0 !px-0')}>
            <button
              type="button"
              onClick={handleClose}
              className={DesignTokens.japhub.button.secondary}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={DesignTokens.japhub.button.primary}
            >
              Criar Usuário
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
