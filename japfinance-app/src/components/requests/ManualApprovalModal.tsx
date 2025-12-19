import { useState } from 'react';
import { X, AlertCircle, DollarSign } from 'lucide-react';
import { PaymentRequest } from '../../services/types';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { CurrencyInput } from '../ui/CurrencyInput';
import { japFinanceApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';
import { formatCurrencyBRL } from '../../utils/transformers';

interface ManualApprovalModalProps {
  request: PaymentRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onApproved: () => void;
}

export const ManualApprovalModal = ({
  request,
  isOpen,
  onClose,
  onApproved,
}: ManualApprovalModalProps) => {
  const [justification, setJustification] = useState('');
  const [increaseBudgetAmount, setIncreaseBudgetAmount] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!request) return;

    if (!justification.trim() || justification.trim().length < 10) {
      toast.error('Justificativa deve ter pelo menos 10 caracteres');
      return;
    }

    try {
      setIsSubmitting(true);
      await japFinanceApi.approveManually(request.id, {
        justification: justification.trim(),
        ...(increaseBudgetAmount > 0 ? { increaseBudgetAmount } : {}),
      });

      toast.success('Solicitação aprovada manualmente com sucesso!');
      setJustification('');
      setIncreaseBudgetAmount(0);
      onApproved();
      onClose();
    } catch (error: any) {
      console.error('Erro ao aprovar solicitação manualmente:', error);
      toast.error(
        error?.response?.data?.message ||
          'Não foi possível aprovar a solicitação. Tente novamente.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!request) return null;

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose}>
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-neutral-200 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning-100 rounded-lg">
              <AlertCircle className="h-5 w-5 text-warning-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-japhub-black">
                Aprovação Manual de Orçamento
              </h2>
              <p className="text-sm text-japhub-gray-medium">
                Aprovar solicitação mesmo sem orçamento disponível
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-japhub-gray-medium" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Informações da Solicitação */}
          <div className="bg-neutral-50 rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-japhub-black">Informações da Solicitação</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-japhub-gray-medium">Valor Solicitado:</span>
                <p className="font-semibold text-japhub-black">
                  {formatCurrencyBRL(request.amount || 0)}
                </p>
              </div>
              <div>
                <span className="text-japhub-gray-medium">Centro de Custo:</span>
                <p className="font-semibold text-japhub-black">{request.costCenter || 'N/A'}</p>
              </div>
              <div>
                <span className="text-japhub-gray-medium">Fornecedor:</span>
                <p className="font-semibold text-japhub-black">
                  {request.supplierName || 'N/A'}
                </p>
              </div>
              <div>
                <span className="text-japhub-gray-medium">Status Atual:</span>
                <p className="font-semibold text-japhub-black">{request.status}</p>
              </div>
            </div>
          </div>

          {/* Aviso */}
          <div className="bg-warning-50 border border-warning-200 rounded-lg p-4 flex gap-3">
            <AlertCircle className="h-5 w-5 text-warning-600 shrink-0 mt-0.5" />
            <div className="text-sm text-warning-800">
              <p className="font-semibold mb-1">Atenção</p>
              <p>
                Esta ação aprovará a solicitação mesmo sem orçamento disponível. Certifique-se de
                que há justificativa adequada para esta aprovação.
              </p>
            </div>
          </div>

          {/* Justificativa */}
          <div>
            <label className="block text-sm font-medium text-japhub-black mb-2">
              Justificativa <span className="text-error-500">*</span>
            </label>
            <textarea
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Descreva a justificativa para aprovar esta solicitação sem orçamento disponível..."
              className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
              rows={5}
              minLength={10}
            />
            <p className="mt-1 text-xs text-japhub-gray-medium">
              Mínimo de 10 caracteres. {justification.length}/1000
            </p>
          </div>

          {/* Aumento de Orçamento (Opcional) */}
          <div>
            <label className="block text-sm font-medium text-japhub-black mb-2">
              <DollarSign className="h-4 w-4 inline mr-1" />
              Aumentar Orçamento (Opcional)
            </label>
            <p className="text-xs text-japhub-gray-medium mb-2">
              Se desejar, você pode aumentar o orçamento do centro de custo para cobrir esta
              solicitação.
            </p>
            <CurrencyInput
              value={increaseBudgetAmount}
              onChange={(value) => setIncreaseBudgetAmount(value || 0)}
              placeholder="0,00"
            />
            {increaseBudgetAmount > 0 && (
              <p className="mt-2 text-sm text-success-600">
                O orçamento será aumentado em {formatCurrencyBRL(increaseBudgetAmount)}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-neutral-200 px-6 py-4 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !justification.trim() || justification.trim().length < 10}
            className="bg-warning-600 hover:bg-warning-700"
          >
            {isSubmitting ? 'Aprovando...' : 'Aprovar Manualmente'}
          </Button>
        </div>
      </div>
    </OverlayModal>
  );
};

