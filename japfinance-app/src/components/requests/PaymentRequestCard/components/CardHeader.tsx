import { memo } from 'react';
import { PaymentRequest } from '../../../../services/types';
import { StatusBadge } from '../../../ui/StatusBadge';
import { Calendar, Clock, CreditCard, AlertCircle, X } from 'lucide-react';
import { useInstallmentInfo } from '../../hooks/useInstallmentInfo';
import { usePaymentRequestUrgency } from '../../hooks/usePaymentRequestUrgency';
import { japFinanceApi } from '../../../../services/japFinanceApi';
import toast from 'react-hot-toast';
import { useState } from 'react';

interface CardHeaderProps {
  request: PaymentRequest;
}

export const CardHeader = memo(({ request }: CardHeaderProps) => {
  const installmentInfo = useInstallmentInfo(request);
  const urgency = usePaymentRequestUrgency(request);
  const [isMarkingAsViewed, setIsMarkingAsViewed] = useState(false);
  const [isViewed, setIsViewed] = useState(request.complianceViewed ?? false);

  const nextInstallment = installmentInfo?.nextInstallment;
  const isInstallmentDate = !!nextInstallment;
  
  // Determinar data de vencimento para exibição
  const dueDate = isInstallmentDate && nextInstallment?.dueDate
    ? new Date(nextInstallment.dueDate)
    : request.dueDate
    ? new Date(request.dueDate)
    : null;

  // Formatar data para exibição
  const formattedDate = dueDate 
    ? dueDate.toLocaleDateString('pt-BR', { 
        day: '2-digit', 
        month: '2-digit',
        year: 'numeric'
      })
    : null;

  // Verificar se deve mostrar badge de alerta
  const showComplianceAlert = (request.status === 'COMPLIANCE_REJECTED' || 
                                request.status === 'COMPLIANCE_PENDING') && 
                               !isViewed;

  const handleMarkAsViewed = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isMarkingAsViewed) return;

    setIsMarkingAsViewed(true);
    try {
      await japFinanceApi.markComplianceAsViewed(request.id);
      setIsViewed(true);
      toast.success('Solicitação marcada como visualizada');
    } catch (error: any) {
      console.error('Erro ao marcar como visualizada:', error);
      toast.error(error?.response?.data?.message || 'Erro ao marcar como visualizada');
    } finally {
      setIsMarkingAsViewed(false);
    }
  };

  return (
    <header className="flex items-center gap-2 flex-wrap">
      <StatusBadge value={request.status} />
      {/* Badge de alerta para compliance pendente/rejeitado não visualizado */}
      {showComplianceAlert && (
        <div className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-error-50 text-error-700 border border-error-200 animate-pulse">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {request.status === 'COMPLIANCE_REJECTED' ? 'Reprovado' : 'Pendente'}
          </span>
          <button
            onClick={handleMarkAsViewed}
            disabled={isMarkingAsViewed}
            className="ml-1 hover:bg-error-100 rounded-full p-0.5 transition-colors disabled:opacity-50"
            aria-label="Marcar como visualizada"
            title="Marcar como visualizada"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
      {urgency && (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${urgency.className}`}>
          <Clock className="h-3 w-3" aria-hidden="true" />
          {urgency.label}
        </span>
      )}
      {/* Badge especial para entrada */}
      {nextInstallment && nextInstallment.isDownPayment && formattedDate && (
        <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">
          <Calendar className="h-3 w-3" aria-hidden="true" />
          Entrada vence em {formattedDate}
        </span>
      )}
      {/* Data de vencimento - Compacta (apenas se não for entrada) */}
      {dueDate && (!nextInstallment || !nextInstallment.isDownPayment) && (
        <div className="flex items-center gap-1 text-xs text-neutral-500">
          <Calendar className="h-3 w-3" />
          <span>
            {dueDate.toLocaleDateString('pt-BR', { 
              day: '2-digit', 
              month: '2-digit'
            })}
          </span>
        </div>
      )}
    </header>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.request.status === nextProps.request.status &&
    prevProps.request.complianceViewed === nextProps.request.complianceViewed
  );
});

CardHeader.displayName = 'CardHeader';

