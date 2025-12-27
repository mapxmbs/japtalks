import { PaymentRequest } from '../../services/types';
import { Calendar, CreditCard, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { useState, memo } from 'react';
import { useInstallmentInfo } from './hooks/useInstallmentInfo';
import {
  formatPaymentRequestTitle,
  formatPaymentRequestAmount,
  formatPaymentRequestScheduledDate,
  formatSecondaryInfo,
} from './utils/paymentRequestFormatters';
import { formatCurrencyBRL } from '../../utils/transformers';

interface PaymentRequestCardContentProps {
  request: PaymentRequest;
}

const PaymentRequestCardContentComponent = ({ request }: PaymentRequestCardContentProps) => {
  const [showInstallments, setShowInstallments] = useState(false);
  
  // Usar hooks e utilitários
  const installmentInfo = useInstallmentInfo(request);
  const displayTitle = formatPaymentRequestTitle(request);
  const formattedAmount = formatPaymentRequestAmount(request);
  const formattedScheduledDate = formatPaymentRequestScheduledDate(request);
  const secondaryInfo = formatSecondaryInfo(request);

  return (
    <section className="space-y-2">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-3 mb-1.5">
            <h3 
              className="font-semibold text-base text-japhub-black leading-tight flex-1 min-w-0"
              title={displayTitle}
            >
              {displayTitle}
            </h3>
            {/* Valor destacado - lado direito */}
            <div className="flex-shrink-0 text-right">
              <div className="text-lg font-semibold text-japhub-black">
                {formattedAmount}
              </div>
            </div>
          </div>
          
          {request.description && (
            <p 
              className="text-sm text-japhub-gray-medium line-clamp-1 mb-1.5"
              title={request.description}
            >
              {request.description}
            </p>
          )}
          
          {/* Informações secundárias em linha compacta */}
          {secondaryInfo.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-japhub-gray-medium">
              {secondaryInfo.map((info, index) => (
                <span key={index}>
                  <span className="truncate max-w-[140px]" title={info}>
                    {info}
                  </span>
                  {index < secondaryInfo.length - 1 && <span className="mx-1">•</span>}
                </span>
              ))}
            </div>
          )}
          
          {/* Indicador de parcelas - mais compacto */}
          {installmentInfo && installmentInfo.total > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <div className="inline-flex items-center gap-1 rounded border border-info-200 bg-info-50 px-1.5 py-0.5 text-xs text-info-700">
                <CreditCard className="h-3 w-3" />
                <span>{installmentInfo.paid}/{installmentInfo.total}</span>
              </div>
              {installmentInfo.nextInstallment && (
                <div className="inline-flex items-center gap-1 rounded border border-warning-200 bg-warning-50 px-1.5 py-0.5 text-xs text-warning-700">
                  <Calendar className="h-3 w-3" />
                  <span>
                    {installmentInfo.nextInstallment.isDownPayment ? 'Entrada' : `${installmentInfo.nextInstallment.installmentNumber}ª`}
                    {installmentInfo.nextInstallment.dueDate && (
                      <> • {new Date(installmentInfo.nextInstallment.dueDate).toLocaleDateString('pt-BR')}</>
                    )}
                  </span>
                </div>
              )}
              <button
                onClick={() => setShowInstallments(!showInstallments)}
                className="inline-flex items-center gap-1 rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-xs text-japhub-gray-medium hover:bg-neutral-50 transition-colors"
                type="button"
              >
                {showInstallments ? (
                  <>
                    <ChevronUp className="h-3 w-3" />
                    Ocultar
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3" />
                    Ver todas ({installmentInfo.total})
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Lista de parcelas expandível */}
      {showInstallments && installmentInfo && installmentInfo.allInstallments && (
        <div className="mt-2 rounded border border-neutral-200 bg-neutral-50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-neutral-100 border-b border-neutral-200">
                <tr>
                  <th className="px-2 py-1.5 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Parcela</th>
                  <th className="px-2 py-1.5 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Valor</th>
                  <th className="px-2 py-1.5 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Vencimento</th>
                  <th className="px-2 py-1.5 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 bg-white">
                {installmentInfo.allInstallments.map((inst, idx) => {
                  const isPaid = !!inst.paidAt;
                  const dueDate = inst.dueDate ? new Date(inst.dueDate) : null;
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  const dueDateOnly = dueDate ? new Date(dueDate) : null;
                  if (dueDateOnly) {
                    dueDateOnly.setHours(0, 0, 0, 0);
                  }
                  const isOverdue = dueDateOnly && dueDateOnly < today && !isPaid;
                  
                  return (
                    <tr key={idx} className={isOverdue ? 'bg-red-50/50' : isPaid ? 'bg-success-50/30' : 'hover:bg-neutral-50/50 transition-colors'}>
                      <td className="px-2 py-1.5 text-xs font-medium text-japhub-black">
                        {inst.isDownPayment ? 'Entrada' : `${inst.installmentNumber}ª`}
                      </td>
                      <td className="px-2 py-1.5 text-xs font-semibold text-japhub-black">
                        {formatCurrencyBRL(inst.amount)}
                      </td>
                      <td className={`px-2 py-1.5 text-xs ${isOverdue ? 'text-red-600 font-semibold' : 'text-japhub-black'}`}>
                        {dueDate ? dueDate.toLocaleDateString('pt-BR') : '—'}
                      </td>
                      <td className="px-2 py-1.5">
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-success-100 px-1.5 py-0.5 text-xs font-medium text-success-700">
                            <Check className="h-3 w-3" />
                            Paga
                          </span>
                        ) : isOverdue ? (
                          <span className="inline-flex items-center rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700">
                            Vencida
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-warning-100 px-1.5 py-0.5 text-xs font-medium text-warning-700">
                            Pendente
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

PaymentRequestCardContentComponent.displayName = 'PaymentRequestCardContent';

export const PaymentRequestCardContent = memo(PaymentRequestCardContentComponent, (prevProps, nextProps) => {
  return prevProps.request.id === nextProps.request.id;
});

