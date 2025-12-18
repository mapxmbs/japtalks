import { PaymentRequest } from '../../services/types';
import { User, Building2, PenTool, FileText, Calendar } from 'lucide-react';
import { formatCurrencyBRL } from '../../utils/transformers';
import { useMemo } from 'react';

interface PaymentRequestCardContentProps {
  request: PaymentRequest;
}

export const PaymentRequestCardContent = ({ request }: PaymentRequestCardContentProps) => {
  const formattedAmount = useMemo(
    () => formatCurrencyBRL(request.amount ?? request.grossAmount),
    [request.amount, request.grossAmount]
  );

  const formattedScheduledDate = useMemo(
    () => request.schedules?.[0] ? new Date(request.schedules[0].scheduledDate).toLocaleDateString('pt-BR') : null,
    [request.schedules]
  );

  const lastBudget = request.budgetChecks?.[0];
  const lastCompliance = request.complianceReviews?.[0];

  const displayTitle = request.expenseType || request.itemCategory || request.description?.substring(0, 50) || 'Solicitação de pagamento';

  return (
    <section className="space-y-4">
      <div className="space-y-2">
        <h3 
          className="font-sans text-lg font-bold text-japhub-black leading-tight md:text-xl truncate"
          title={displayTitle}
        >
          {displayTitle}
        </h3>
        {request.description && (
          <p 
            className="text-sm leading-relaxed text-japhub-gray-medium line-clamp-2 cursor-help"
            title={request.description}
          >
            {request.description}
          </p>
        )}
      </div>

      {/* Informações Principais - Grid Responsivo */}
      <div className="grid gap-4 md:gap-5 md:grid-cols-2">
        {/* Coluna Esquerda - Metadados */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <span 
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-japhub-gray-medium shadow-sm transition-colors hover:border-neutral-300 hover:bg-neutral-50 md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm cursor-help"
              title={request.requester?.name ?? 'Solicitante'}
            >
              <User className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
              <span className="truncate max-w-[100px] md:max-w-[120px]">{request.requester?.name ?? 'Solicitante'}</span>
            </span>
            <span 
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-japhub-gray-medium shadow-sm transition-colors hover:border-neutral-300 hover:bg-neutral-50 md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm"
              title={`Centro de custo: ${request.costCenter}`}
            >
              <Building2 className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
              {request.costCenter}
            </span>
            {request.documentNumber && (
              <span 
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-japhub-gray-medium shadow-sm transition-colors hover:border-neutral-300 hover:bg-neutral-50 md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm"
                title={`Documento: ${request.documentNumber}`}
              >
                <PenTool className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
                {request.documentNumber}
              </span>
            )}
            {request.attachments && request.attachments.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-info-200 bg-info-50 px-2 py-1 text-xs font-semibold text-info-700 shadow-sm transition-colors hover:bg-info-100 hover:border-info-300 md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm">
                <FileText className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
                {request.attachments.length} anexo{request.attachments.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Coluna Direita - Valores e Status */}
        <div className="relative overflow-hidden rounded-lg border-2 border-neutral-200 bg-gradient-to-br from-white via-white to-neutral-50/60 p-3 shadow-md md:rounded-xl md:p-4">
          {/* Decorações sutis nos cantos */}
          <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-info-100/30 blur-2xl md:-right-6 md:-top-6 md:h-20 md:w-20" aria-hidden="true" />
          <div className="absolute -left-3 -bottom-3 h-12 w-12 rounded-full bg-japhub-gray-light/20 blur-xl md:h-16 md:w-16" aria-hidden="true" />
          
          <dl className="relative space-y-3">
            {/* Valor Principal - Destacado */}
            <div className="space-y-1 border-b border-neutral-100 pb-3">
              <dt className="text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">Valor</dt>
              <dd className="text-xl font-bold text-japhub-black md:text-2xl">
                {formattedAmount}
              </dd>
            </div>
            
            {/* Informações Secundárias */}
            <div className="space-y-2">
              {request.supplierName && (
                <div className="flex items-center justify-between rounded-lg bg-white/60 px-2 py-1 md:px-2.5 md:py-1.5">
                  <dt className="flex items-center gap-1 text-xs font-medium text-japhub-gray-medium md:gap-1.5">
                    <Building2 className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
                    Fornecedor
                  </dt>
                  <dd className="text-xs font-semibold text-japhub-black truncate max-w-[100px] md:max-w-[120px]" title={request.supplierName}>
                    {request.supplierName}
                  </dd>
                </div>
              )}
              {formattedScheduledDate && (
                <div className="flex items-center justify-between rounded-lg bg-white/60 px-2 py-1 md:px-2.5 md:py-1.5">
                  <dt className="flex items-center gap-1 text-xs font-medium text-japhub-gray-medium md:gap-1.5">
                    <Calendar className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
                    Programado
                  </dt>
                  <dd className="text-xs font-semibold text-japhub-black">
                    {formattedScheduledDate}
                  </dd>
                </div>
              )}
            </div>
            
            {/* Status de Aprovação */}
            {(lastBudget || lastCompliance) && (
              <div className="space-y-2 border-t border-neutral-100 pt-3">
                {lastBudget && (
                  <div className="flex items-center justify-between rounded-lg bg-neutral-50/80 px-2 py-1 text-xs md:px-2.5 md:py-1.5">
                    <span className="font-medium text-japhub-gray-medium">Orçamento</span>
                    <span className="font-semibold text-japhub-black">{lastBudget.status}</span>
                  </div>
                )}
                {lastCompliance && (
                  <div className="flex items-center justify-between rounded-lg bg-neutral-50/80 px-2 py-1 text-xs md:px-2.5 md:py-1.5">
                    <span className="font-medium text-japhub-gray-medium">Compliance</span>
                    <span className="font-semibold text-japhub-black">{lastCompliance.status}</span>
                  </div>
                )}
              </div>
            )}
          </dl>
        </div>
      </div>
    </section>
  );
};

