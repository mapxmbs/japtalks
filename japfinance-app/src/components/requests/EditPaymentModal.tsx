import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { X, Calendar, DollarSign, AlertCircle } from 'lucide-react';
import { PaymentRequest, PaymentSchedule, PaymentInstallment } from '../../services/types';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { CurrencyInput } from '../ui/CurrencyInput';
import { formatCurrencyBRL, formatDateLocal } from '../../utils/transformers';
import toast from 'react-hot-toast';
import { japFinanceApi } from '../../services/japFinanceApi';

interface EditPaymentModalProps {
  request: PaymentRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  isAdmin?: boolean;
}

interface EditPaymentFormData {
  paidDate: string;
  paidAmount: number;
  // Campos adicionais apenas para admin
  paymentMethod?: string;
  notes?: string;
}

export const EditPaymentModal = ({ 
  request, 
  isOpen, 
  onClose, 
  onSuccess,
  isAdmin = false 
}: EditPaymentModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingInstallment, setEditingInstallment] = useState<PaymentInstallment | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<PaymentSchedule | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EditPaymentFormData>({
    defaultValues: {
      paidDate: '',
      paidAmount: 0,
      paymentMethod: '',
      notes: '',
    },
  });

  // Determinar qual pagamento está sendo editado
  useEffect(() => {
    if (!request || !isOpen) {
      setEditingInstallment(null);
      setEditingSchedule(null);
      return;
    }

    // Se tem parcelas, encontrar a primeira parcela paga
    if (request.installments && request.installments.length > 0) {
      const paidInstallments = request.installments.filter(i => i.paidAt);
      if (paidInstallments.length > 0) {
        setEditingInstallment(paidInstallments[0]);
        setEditingSchedule(null);
        reset({
          paidDate: paidInstallments[0].paidAt 
            ? new Date(paidInstallments[0].paidAt).toISOString().substring(0, 10)
            : '',
          paidAmount: paidInstallments[0].paidAmount || paidInstallments[0].amount || 0,
          paymentMethod: request.paymentMethod || '',
          notes: '',
        });
        return;
      }
    }

    // Se não tem parcelas, usar o schedule pago
    const paidSchedule = request.schedules?.find(s => s.status === 'PAID');
    if (paidSchedule) {
      setEditingSchedule(paidSchedule);
      setEditingInstallment(null);
      reset({
        paidDate: paidSchedule.executedDate 
          ? new Date(paidSchedule.executedDate).toISOString().substring(0, 10)
          : '',
        paidAmount: paidSchedule.paidAmount || request.amount || request.grossAmount || 0,
        paymentMethod: paidSchedule.paymentMethod || request.paymentMethod || '',
        notes: paidSchedule.notes || '',
      });
      return;
    }

    // Fallback: usar dados da solicitação
    reset({
      paidDate: request.updatedAt 
        ? new Date(request.updatedAt).toISOString().substring(0, 10)
        : '',
      paidAmount: request.amount || request.grossAmount || 0,
      paymentMethod: request.paymentMethod || '',
      notes: '',
    });
  }, [request, isOpen, reset]);

  const onSubmit = async (data: EditPaymentFormData) => {
    if (!request) return;

    try {
      setIsSubmitting(true);

      // Se está editando uma parcela
      if (editingInstallment && editingInstallment.id) {
        await japFinanceApi.updateInstallment(editingInstallment.id, {
          paidAt: new Date(data.paidDate).toISOString(),
          paidAmount: data.paidAmount,
        });

        toast.success('Parcela atualizada com sucesso.');
        onSuccess();
        onClose();
        return;
      }

      // Se está editando um schedule
      if (editingSchedule) {
        await japFinanceApi.updatePayment(editingSchedule.id, {
          executedDate: new Date(data.paidDate).toISOString(),
          paidAmount: data.paidAmount,
          notes: isAdmin ? data.notes : undefined,
          paymentMethod: isAdmin ? (data.paymentMethod as any) : undefined,
        });

        toast.success('Pagamento atualizado com sucesso.');
        onSuccess();
        onClose();
        return;
      }

      // Se não tem schedule nem installment, criar um novo schedule e executar
      // Criar schedule e executar com novos dados
      const schedule = await japFinanceApi.schedulePayment(request.id, {
        paymentMethod: (data.paymentMethod as any) || request.paymentMethod || 'PIX',
        scheduledDate: new Date(data.paidDate).toISOString(),
        notes: data.notes || `Pagamento editado - Valor: ${formatCurrencyBRL(data.paidAmount)}`,
      });

      await japFinanceApi.executePayment(schedule.id, {
        executedDate: new Date(data.paidDate).toISOString(),
        status: 'PAID',
        notes: data.notes || `Pagamento editado`,
      });

      toast.success('Pagamento atualizado com sucesso.');
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Erro ao atualizar pagamento:', error);
      toast.error(error?.response?.data?.message || 'Não foi possível atualizar o pagamento.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!request) return null;

  const hasInstallments = request.installments && request.installments.length > 0;
  const paidInstallments = hasInstallments 
    ? request.installments!.filter(i => i.paidAt) 
    : [];
  const paidSchedule = request.schedules?.find(s => s.status === 'PAID');

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose} title="Editar Pagamento" size="md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Informações da solicitação */}
        <div className="rounded-lg border border-japhub-gray-light bg-japhub-gray-light p-4">
          <h3 className="text-sm font-semibold text-japhub-text mb-2">
            {request.expenseType || request.itemCategory || 'Solicitação de Pagamento'}
          </h3>
          <div className="text-sm text-japhub-gray-medium space-y-1">
            <p>ID: {request.id.slice(0, 8)}...</p>
            <p>Valor original: {formatCurrencyBRL(request.amount || request.grossAmount)}</p>
            {hasInstallments && (
              <p>
                {paidInstallments.length} de {request.installments!.length} parcela(s) paga(s)
              </p>
            )}
          </div>
        </div>

        {/* Informações do pagamento sendo editado */}
        {(editingInstallment || editingSchedule) && (
          <div className="rounded-lg border border-info-200 bg-info-50 p-4">
            <h4 className="text-sm font-semibold text-japhub-text mb-2">
              {editingInstallment 
                ? `Parcela ${editingInstallment.isDownPayment ? 'Entrada' : `${editingInstallment.installmentNumber}ª`}`
                : 'Pagamento Único'}
            </h4>
            <div className="text-sm text-japhub-gray-medium">
              {editingInstallment && (
                <p>Valor da parcela: {formatCurrencyBRL(editingInstallment.amount)}</p>
              )}
              {editingSchedule && (
                <p>Método: {editingSchedule.paymentMethod}</p>
              )}
            </div>
          </div>
        )}

        {/* Campos editáveis */}
        <div className="space-y-4">
          {/* Data de pagamento */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-japhub-text mb-2">
              <Calendar className="h-4 w-4 text-info-600" />
              Data de Pagamento *
            </label>
            <input
              type="date"
              {...register('paidDate', { 
                required: 'Data de pagamento é obrigatória',
              })}
              className="w-full rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
            />
            {errors.paidDate && (
              <p className="mt-1 text-sm text-red-600">{errors.paidDate.message}</p>
            )}
          </div>

          {/* Valor pago */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-japhub-text mb-2">
              <DollarSign className="h-4 w-4 text-info-600" />
              Valor Pago *
            </label>
            {/* Campo oculto para validação do react-hook-form */}
            <input
              type="hidden"
              {...register('paidAmount', { 
                required: 'Valor pago é obrigatório',
                min: { value: 0.01, message: 'Valor deve ser maior que zero' },
                valueAsNumber: true,
              })}
            />
            <CurrencyInput
              value={watch('paidAmount')}
              onChange={(value) => {
                const numValue = value ?? 0;
                setValue('paidAmount', numValue, { 
                  shouldValidate: true,
                  shouldDirty: true 
                });
              }}
              className="w-full rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
              placeholder="0,00"
              required
              min={0.01}
            />
            {errors.paidAmount && (
              <p className="mt-1 text-sm text-red-600">{errors.paidAmount.message}</p>
            )}
          </div>

          {/* Campos adicionais apenas para admin */}
          {isAdmin && (
            <>
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-japhub-text mb-2">
                  Método de Pagamento
                </label>
                <select
                  {...register('paymentMethod')}
                  className="w-full rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                >
                  <option value="PIX">PIX</option>
                  <option value="BOLETO">BOLETO</option>
                  <option value="CARD">CARTÃO</option>
                  <option value="TRANSFER">TRANSFERÊNCIA</option>
                  <option value="ENCONTRO_DE_CONTAS">ENCONTRO DE CONTAS</option>
                  <option value="ARQUIVO_BANCARIO">ARQUIVO BANCÁRIO</option>
                  <option value="DINHEIRO">DINHEIRO</option>
                  <option value="DINHEIRO_LOGISTICA">DINHEIRO LOGÍSTICA</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-japhub-text mb-2">
                  Observações
                </label>
                <textarea
                  {...register('notes')}
                  rows={3}
                  className="w-full rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                  placeholder="Observações sobre a edição..."
                />
              </div>
            </>
          )}
        </div>


        {/* Botões */}
        <div className="flex gap-3 justify-end pt-4 border-t border-japhub-gray-light">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            isLoading={isSubmitting}
          >
            {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
          </Button>
        </div>
      </form>
    </OverlayModal>
  );
};

