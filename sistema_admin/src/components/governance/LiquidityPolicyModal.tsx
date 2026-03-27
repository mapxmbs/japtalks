import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X, Settings, DollarSign, Clock, FileText, CheckCircle } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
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
    reset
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
        payload.isActive = data.isActive;
        await axios.put(
          `${API_BASE_URL}/governance/liquidity-policies/${policy.id}`,
          payload,
          { headers: getAuthHeaders() }
        );
        toast.success('Política atualizada com sucesso');
      } else {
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
    <div className={DesignTokens.modal.overlay}>
      <div className={clsx(DesignTokens.modal.container, '!max-w-2xl')}>
        <div className={clsx(DesignTokens.modal.header, 'flex items-center justify-between border-b border-zinc-200/70')}>
          <div className="flex items-center space-x-2">
            <Settings className="h-5 w-5 text-japhub-gray-dark" />
            <h3 className={DesignTokens.typography.modalTitle}>
              {isEditMode ? 'Editar Política de Liquidez' : 'Nova Política de Liquidez'}
            </h3>
          </div>
          <button
            onClick={handleClose}
            className={DesignTokens.button.icon}
            disabled={isSubmitting}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className={clsx(DesignTokens.modal.body, 'space-y-4')}>
          <div>
            <label htmlFor="name" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
              Nome da Política *
            </label>
            <div className="relative">
              <Settings className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4" />
              <input
                {...register('name', {
                  required: 'Nome é obrigatório',
                  minLength: {
                    value: 3,
                    message: 'Nome deve ter pelo menos 3 caracteres'
                  }
                })}
                type="text"
                className={clsx(DesignTokens.japhub.form.control, 'pl-10')}
                placeholder="Ex: Política Conservadora"
                disabled={isSubmitting}
              />
            </div>
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="description" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
              Descrição
            </label>
            <textarea
              {...register('description')}
              rows={3}
              className={DesignTokens.japhub.form.control}
              placeholder="Descreva o propósito e critérios desta política..."
              disabled={isSubmitting}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="minCashReserve" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
                Reserva Mínima de Caixa (R$)
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4" />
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
                  className={clsx(DesignTokens.japhub.form.control, 'pl-10')}
                  placeholder="0.00"
                  disabled={isSubmitting}
                />
              </div>
              {errors.minCashReserve && (
                <p className="mt-1 text-sm text-red-600">{errors.minCashReserve.message}</p>
              )}
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>
                Valor mínimo que deve permanecer no caixa
              </p>
            </div>

            <div>
              <label htmlFor="maxPaymentDelay" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
                Atraso Máximo de Pagamento (dias)
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4" />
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
                  className={clsx(DesignTokens.japhub.form.control, 'pl-10')}
                  placeholder="30"
                  disabled={isSubmitting}
                />
              </div>
              {errors.maxPaymentDelay && (
                <p className="mt-1 text-sm text-red-600">{errors.maxPaymentDelay.message}</p>
              )}
              <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>
                Prazo máximo (em dias) para adiar um pagamento
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="priorityRules" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
              Regras de Prioridade (JSON)
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 text-zinc-400 h-4 w-4" />
              <textarea
                {...register('priorityRules')}
                rows={6}
                className={clsx(DesignTokens.japhub.form.control, 'pl-10 font-mono')}
                placeholder='{"criteria": "discount_percentage", "minDiscount": 5, "priority": "high"}'
                disabled={isSubmitting}
              />
            </div>
            <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>
              JSON opcional para definir critérios de priorização de pagamentos
            </p>
          </div>

          <div>
            <label htmlFor="autoApprovalRules" className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>
              Regras de Aprovação Automática (JSON)
            </label>
            <div className="relative">
              <CheckCircle className="absolute left-3 top-3 text-zinc-400 h-4 w-4" />
              <textarea
                {...register('autoApprovalRules')}
                rows={6}
                className={clsx(DesignTokens.japhub.form.control, 'pl-10 font-mono')}
                placeholder='{"maxAmount": 10000, "requiresBudgetCheck": true, "allowedSuppliers": []}'
                disabled={isSubmitting}
              />
            </div>
            <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>
              JSON opcional para definir critérios de aprovação automática
            </p>
          </div>

          <div>
            <label className="flex items-center space-x-3">
              <input
                {...register('isActive')}
                type="checkbox"
                className="h-4 w-4 text-japhub-gray-dark focus-visible:ring-zinc-900/20 border-zinc-300 rounded"
                disabled={isSubmitting}
              />
              <span className={DesignTokens.typography.label}>
                Política ativa
              </span>
            </label>
            <p className={clsx('mt-1', DesignTokens.typography.bodySmall)}>
              Apenas políticas ativas são aplicadas pelo sistema
            </p>
          </div>

          <div className={clsx('p-4 bg-zinc-50', DesignTokens.border.radiusSmall)}>
            <h4 className={clsx(DesignTokens.typography.label, 'mb-2')}>Dicas:</h4>
            <ul className={clsx(DesignTokens.typography.bodySmall, 'space-y-1')}>
              <li><strong>Reserva Mínima:</strong> Protege o caixa da empresa (ex: R$ 500.000)</li>
              <li><strong>Atraso Máximo:</strong> Define prazo limite para pagamentos (ex: 30 dias)</li>
              <li><strong>Regras de Prioridade:</strong> Use JSON para priorizar pagamentos com desconto, fornecedores críticos, etc.</li>
              <li><strong>Aprovação Automática:</strong> Use JSON para aprovar automaticamente pagamentos dentro de critérios específicos</li>
            </ul>
          </div>

          <div className={clsx(DesignTokens.modal.footer, '!bg-transparent !border-0 !px-0')}>
            <button
              type="button"
              onClick={handleClose}
              className={DesignTokens.japhub.button.secondary}
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={DesignTokens.japhub.button.primary}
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
