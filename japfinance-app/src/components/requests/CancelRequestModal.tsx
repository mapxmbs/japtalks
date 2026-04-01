import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import toast from 'react-hot-toast';
import { japFinanceApi } from '../../services/japFinanceApi';
import { PaymentRequest } from '../../services/types';
import { getUser } from '@japhub/shared';

interface CancelRequestModalProps {
  request: PaymentRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onCanceled: () => void;
}

export const CancelRequestModal = ({ request, isOpen, onClose, onCanceled }: CancelRequestModalProps) => {
  const [reason, setReason] = useState('');
  const [isCanceling, setIsCanceling] = useState(false);

  const user = getUser();
  const isAdmin = user?.role === 'admin';

  // Admin pode cancelar qualquer solicitação, exceto as já canceladas
  // Usuários normais só podem cancelar se não estiver paga, fechada ou cancelada
  const canCancel = request && 
    request.status !== 'CANCELED' && 
    (isAdmin || (
      request.status !== 'PAID' && 
      request.status !== 'CLOSED' &&
      !(request.complianceReviews?.[0]?.status === 'APPROVED')
    ));

  const handleCancel = async () => {
    if (!request || !reason.trim()) {
      toast.error('Por favor, informe o motivo do cancelamento');
      return;
    }

    setIsCanceling(true);
    try {
      await japFinanceApi.cancelRequest(request.id, reason);
      toast.success('Solicitação cancelada com sucesso');
      
      // Disparar evento para atualizar outras páginas
      localStorage.setItem('payment-request-updated', Date.now().toString());
      window.dispatchEvent(new Event('payment-request-updated'));
      
      setReason('');
      onCanceled();
      onClose();
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.message ?? 'Erro ao cancelar solicitação');
    } finally {
      setIsCanceling(false);
    }
  };

  if (!request) return null;

  return (
    <OverlayModal
      isOpen={isOpen}
      onClose={onClose}
      title="Cancelar Solicitação"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isCanceling}>
            Fechar
          </Button>
          <Button
            variant="error"
            onClick={handleCancel}
            disabled={!canCancel || !reason.trim() || isCanceling}
            isLoading={isCanceling}
          >
            Confirmar Cancelamento
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {!canCancel && (
          <div className="rounded-xl border border-error-200 bg-error-50 p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-error-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-error-900">Não é possível cancelar esta solicitação</p>
              <p className="text-sm text-error-700 mt-1">
                {request.complianceReviews?.[0]?.status === 'APPROVED'
                  ? 'Solicitações com compliance concluído não podem ser canceladas.'
                  : `Solicitações com status ${request.status} não podem ser canceladas.`}
              </p>
            </div>
          </div>
        )}

        {canCancel && (
          <>
            <div className="rounded-xl border border-warning-200 bg-warning-50 p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-warning-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-warning-900">Atenção</p>
                <p className="text-sm text-warning-700 mt-1">
                  {request.status === 'PAID' || request.status === 'CLOSED' 
                    ? 'Ao cancelar esta solicitação, o valor gasto será revertido no orçamento automaticamente.'
                    : 'Ao cancelar esta solicitação, o orçamento comprometido será revertido automaticamente.'}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-japhub-text mb-2">
                Motivo do cancelamento *
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-error-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                placeholder="Descreva o motivo do cancelamento..."
              />
            </div>

            <div className="text-sm text-japhub-gray-medium">
              <p className="font-medium mb-1">Informações da solicitação:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Valor: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(request.amount ?? request.grossAmount)}</li>
                <li>Status atual: {request.status}</li>
              </ul>
            </div>
          </>
        )}
      </div>
    </OverlayModal>
  );
};

