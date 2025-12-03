import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X, Settings, DollarSign, Clock, FileText, CheckCircle } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, getAuthHeaders } from '../../utils/apiConfig';

interface LiquidityPolicy {
  id: string;
  name: string;
  description?: string;
  minCashReserve?: number | string;
  maxPaymentDelay?: number;
  priorityRules?: any;
  autoApprovalRules?: any;
  isActive: boolean;
  createdAt: string;
}

interface LiquidityPolicyFormData {
  name: string;
  description?: string;
  minCashReserve?: number;
  maxPaymentDelay?: number;
  priorityRules?: string;
  autoApprovalRules?: string;
  isActive: boolean;
}

interface LiquidityPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  policy?: LiquidityPolicy | null;
  onSuccess: () => void;
}

export const LiquidityPolicyModal: React.FC<LiquidityPolicyModalProps> = ({
  isOpen,
  onClose,
  policy,
  onSuccess
}) => {
  const isEditMode = !!policy;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch
  } = useForm<LiquidityPolicyFormData>({
    defaultValues: {
      isActive: true
    }
  });

  useEffect(() => {
    if (policy && isOpen) {
      reset({
        name: policy.name,
        description: policy.description || '',
        minCashReserve: policy.minCashReserve 
          ? (typeof policy.minCashReserve === 'string' 
              ? parseFloat(policy.minCashReserve) 
              : policy.minCashReserve)
          : undefined,
        maxPaymentDelay: policy.maxPaymentDelay || undefined,
        priorityRules: policy.priorityRules ? JSON.stringify(policy.priorityRules, null, 2) : '',
        autoApprovalRules: policy.autoApprovalRules ? JSON.stringify(policy.autoApprovalRules, null, 2) : '',
        isActive: policy.isActive
      });
    } else if (isOpen) {
      reset({
        name: '',
        description: '',
        minCashReserve: undefined,
        maxPaymentDelay: undefined,
        priorityRules: '',
        autoApprovalRules: '',
        isActive: true
      });
    }
  }, [policy, isOpen, reset]);

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFormSubmit = async (data: LiquidityPolicyFormData) => {
    try {
      // Parse JSON fields
      let priorityRules: any = null;
      let autoApprovalRules: any = null;

      if (data.priorityRules?.trim()) {
        try {
          priorityRules = JSON.parse(data.priorityRules);
        } catch (e) {
          toast.error('Regras de prioridade devem ser um JSON válido');
          return;
        }
      }

      if (data.autoApprovalRules?.trim()) {
        try {
          autoApprovalRules = JSON.parse(data.autoApprovalRules);
        } catch (e) {
          toast.error('Regras de aprovação automática devem ser um JSON válido');
          return;
        }
      }

      const payload: any = {
        name: data.name,
        description: data.description || undefined,
        minCashReserve: data.minCashReserve,
        maxPaymentDelay: data.maxPaymentDelay,
        priorityRules: priorityRules,
        autoApprovalRules: autoApprovalRules,
      };

      if (isEditMode && policy) {
        // Update - inclui isActive
        payload.isActive = data.isActive;
        await axios.put(
          `${API_BASE_URL}/governance/liquidity-policies/${policy.id}`,
          payload,
          { headers: getAuthHeaders() }
        );
        toast.success('Política atualizada com sucesso');
      } else {
        // Create - não inclui isActive (será true por padrão no banco)
        await axios.post(
          `${API_BASE_URL}/governance/liquidity-policies`,
          payload,
          { headers: getAuthHeaders() }
        );
        toast.success('Política criada com sucesso');
      }

      reset();
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Erro ao salvar política:', error);
      toast.error(error?.response?.data?.message || 'Erro ao salvar política');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <Settings className="h-5 w-5 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              {isEditMode ? 'Editar Política de Liquidez' : 'Nova Política de Liquidez'}
            </h3>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={isSubmitting}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-4">
          {/* Nome */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Nome da Política *
            </label>
            <div className="relative">
              <Settings className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                {...register('name', {
                  required: 'Nome é obrigatório',
                  minLength: {
                    value: 3,
                    message: 'Nome deve ter pelo menos 3 caracteres'
                  }
                })}
                type="text"
                className="pl-10 input input-md w-full"
                placeholder="Ex: Política Conservadora"
                disabled={isSubmitting}
              />
            </div>
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          {/* Descrição */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Descrição
            </label>
            <textarea
              {...register('description')}
              rows={3}
              className="input input-md w-full"
              placeholder="Descreva o propósito e critérios desta política..."
              disabled={isSubmitting}
            />
          </div>

          {/* Grid: Reserva Mínima e Atraso Máximo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Reserva Mínima de Caixa */}
            <div>
              <label htmlFor="minCashReserve" className="block text-sm font-medium text-gray-700 mb-2">
                Reserva Mínima de Caixa (R$)
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  {...register('minCashReserve', {
                    min: {
                      value: 0,
                      message: 'Valor deve ser positivo'
                    },
                    valueAsNumber: true
                  })}
                  type="number"
                  step="0.01"
                  min="0"
                  className="pl-10 input input-md w-full"
                  placeholder="0.00"
                  disabled={isSubmitting}
                />
              </div>
              {errors.minCashReserve && (
                <p className="mt-1 text-sm text-red-600">{errors.minCashReserve.message}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                Valor mínimo que deve permanecer no caixa
              </p>
            </div>

            {/* Atraso Máximo de Pagamento */}
            <div>
              <label htmlFor="maxPaymentDelay" className="block text-sm font-medium text-gray-700 mb-2">
                Atraso Máximo de Pagamento (dias)
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  {...register('maxPaymentDelay', {
                    min: {
                      value: 0,
                      message: 'Valor deve ser positivo'
                    },
                    valueAsNumber: true
                  })}
                  type="number"
                  min="0"
                  className="pl-10 input input-md w-full"
                  placeholder="30"
                  disabled={isSubmitting}
                />
              </div>
              {errors.maxPaymentDelay && (
                <p className="mt-1 text-sm text-red-600">{errors.maxPaymentDelay.message}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                Prazo máximo (em dias) para adiar um pagamento
              </p>
            </div>
          </div>

          {/* Regras de Prioridade */}
          <div>
            <label htmlFor="priorityRules" className="block text-sm font-medium text-gray-700 mb-2">
              Regras de Prioridade (JSON)
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 text-gray-400 h-4 w-4" />
              <textarea
                {...register('priorityRules')}
                rows={6}
                className="pl-10 input input-md w-full font-mono text-sm"
                placeholder='{"criteria": "discount_percentage", "minDiscount": 5, "priority": "high"}'
                disabled={isSubmitting}
              />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              JSON opcional para definir critérios de priorização de pagamentos
            </p>
          </div>

          {/* Regras de Aprovação Automática */}
          <div>
            <label htmlFor="autoApprovalRules" className="block text-sm font-medium text-gray-700 mb-2">
              Regras de Aprovação Automática (JSON)
            </label>
            <div className="relative">
              <CheckCircle className="absolute left-3 top-3 text-gray-400 h-4 w-4" />
              <textarea
                {...register('autoApprovalRules')}
                rows={6}
                className="pl-10 input input-md w-full font-mono text-sm"
                placeholder='{"maxAmount": 10000, "requiresBudgetCheck": true, "allowedSuppliers": []}'
                disabled={isSubmitting}
              />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              JSON opcional para definir critérios de aprovação automática
            </p>
          </div>

          {/* Status */}
          <div>
            <label className="flex items-center space-x-3">
              <input
                {...register('isActive')}
                type="checkbox"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={isSubmitting}
              />
              <span className="text-sm font-medium text-gray-700">
                Política ativa
              </span>
            </label>
            <p className="text-xs text-gray-500 mt-1">
              Apenas políticas ativas são aplicadas pelo sistema
            </p>
          </div>

          {/* Informações de ajuda */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-blue-900 mb-2">💡 Dicas:</h4>
            <ul className="text-xs text-blue-800 space-y-1">
              <li><strong>Reserva Mínima:</strong> Protege o caixa da empresa (ex: R$ 500.000)</li>
              <li><strong>Atraso Máximo:</strong> Define prazo limite para pagamentos (ex: 30 dias)</li>
              <li><strong>Regras de Prioridade:</strong> Use JSON para priorizar pagamentos com desconto, fornecedores críticos, etc.</li>
              <li><strong>Aprovação Automática:</strong> Use JSON para aprovar automaticamente pagamentos dentro de critérios específicos</li>
            </ul>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-outline btn-md"
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-md"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Salvando...' : isEditMode ? 'Salvar Alterações' : 'Criar Política'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

