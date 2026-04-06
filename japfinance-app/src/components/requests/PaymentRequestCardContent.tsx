import { PaymentRequest } from '../../services/types';
import { User, Building2, PenTool, FileText, Calendar, CreditCard, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { formatCurrencyBRL, formatDateLocal } from '../../utils/transformers';
import { useMemo, useState } from 'react';

interface PaymentRequestCardContentProps {
  request: PaymentRequest;
}

export const PaymentRequestCardContent = ({ request }: PaymentRequestCardContentProps) => {
  const [showInstallments, setShowInstallments] = useState(false);
  
  const formattedAmount = useMemo(
    () => formatCurrencyBRL(request.amount ?? request.grossAmount),
    [request.amount, request.grossAmount]
  );

  const formattedScheduledDate = useMemo(
    () => request.schedules?.[0] ? formatDateLocal(request.schedules[0].scheduledDate) : null,
    [request.schedules]
  );

  const lastBudget = request.budgetChecks?.[0];
  const lastCompliance = request.complianceReviews?.[0];

  const displayTitle = request.expenseType || request.itemCategory || request.description?.substring(0, 50) || 'Solicitação de pagamento';

  // Calcular informações de parcelas
  const installmentInfo = useMemo(() => {
    // Debug: verificar se installments existe
    if (process.env.NODE_ENV === 'development') {
      console.log('PaymentRequest installments:', {
        hasInstallments: !!request.installments,
        installmentsLength: request.installments?.length,
        installments: request.installments,
        requestId: request.id,
        paymentMethod: request.paymentMethod
      });
    }
    
    if (!request.installments || request.installments.length === 0) return null;
    
    const unpaidInstallments = request.installments.filter(i => !i.paidAt);
    const paidInstallments = request.installments.filter(i => i.paidAt);
    const totalInstallments = request.installments.length;
    
    // Encontrar próxima parcela pendente
    const nextInstallment = unpaidInstallments
      .sort((a, b) => {
        const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
        const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
        return dateA - dateB;
      })[0];
    
    return {
      total: totalInstallments,
      paid: paidInstallments.length,
      unpaid: unpaidInstallments.length,
      nextInstallment,
      allInstallments: request.installments.sort((a, b) => {
        const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
        const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
        return dateA - dateB;
      })
    };
  }, [request.installments]);

  return (
    <section className="space-y-4">
      <div className="space-y-2">
        <h3 
          className="font-sans text-xl font-bold text-japhub-text leading-tight md:text-xl truncate"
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
        
        {/* Indicador de parcelas */}
        {installmentInfo && installmentInfo.total > 1 && (
          <div className="space-y-2 mt-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-info-200 bg-info-50 px-2.5 py-1 text-sm font-medium text-info-700">
                <CreditCard className="h-3.5 w-3.5" />
                <span>
                  <strong>{installmentInfo.paid}/{installmentInfo.total}</strong> parcelas pagas
                </span>
              </div>
              {installmentInfo.nextInstallment && (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-warning-200 bg-warning-50 px-2.5 py-1 text-sm font-medium text-warning-700">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    Próxima: <strong>{installmentInfo.nextInstallment.isDownPayment ? 'Entrada' : `${installmentInfo.nextInstallment.installmentNumber}ª`}</strong>
                    {installmentInfo.nextInstallment.dueDate && (
                      <> • {formatDateLocal(installmentInfo.nextInstallment.dueDate)}</>
                    )}
                  </span>
                </div>
              )}
              <button
                onClick={() => setShowInstallments(!showInstallments)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-japhub-gray-light bg-white px-2.5 py-1 text-sm font-medium text-japhub-gray-medium hover:bg-japhub-gray-light transition-colors"
                type="button"
              >
                {showInstallments ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Ocultar parcelas
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Ver todas as parcelas ({installmentInfo.total})
                  </>
                )}
              </button>
            </div>
            
            {/* Lista de parcelas expandível */}
            {showInstallments && installmentInfo.allInstallments && (
              <div className="mt-2 rounded-lg border border-japhub-gray-light bg-japhub-gray-light overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-japhub-gray-light border-b border-japhub-gray-light">
                      <tr>
                        <th className="px-3 py-2 text-left text-sm font-semibold text-japhub-gray-medium uppercase">Parcela</th>
                        <th className="px-3 py-2 text-left text-sm font-semibold text-japhub-gray-medium uppercase">Valor</th>
                        <th className="px-3 py-2 text-left text-sm font-semibold text-japhub-gray-medium uppercase">Vencimento</th>
                        <th className="px-3 py-2 text-left text-sm font-semibold text-japhub-gray-medium uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-japhub-gray-light bg-white">
                      {installmentInfo.allInstallments.map((inst, idx) => {
                        const isPaid = !!inst.paidAt;
                        const dueDate = inst.dueDate ? new Date(inst.dueDate) : null;
                        const isOverdue = dueDate && dueDate < new Date() && !isPaid;
                        
                        return (
                          <tr key={idx} className={isOverdue ? 'bg-red-50/50' : isPaid ? 'bg-success-50/30' : 'hover:bg-japhub-gray-light/50 transition-colors'}>
                            <td className="px-3 py-2 text-sm font-medium text-japhub-text">
                              {inst.isDownPayment ? 'Entrada' : `${inst.installmentNumber}ª`}
                            </td>
                            <td className="px-3 py-2 text-sm font-semibold text-japhub-text">
                              {formatCurrencyBRL(inst.amount)}
                            </td>
                            <td className={`px-3 py-2 text-sm ${isOverdue ? 'text-red-600 font-semibold' : 'text-japhub-text'}`}>
                              {dueDate ? dueDate.toLocaleDateString('pt-BR') : '—'}
                            </td>
                            <td className="px-3 py-2">
                              {isPaid ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-success-100 px-2 py-0.5 text-sm font-medium text-success-700">
                                  <Check className="h-3 w-3" />
                                  Paga
                                </span>
                              ) : isOverdue ? (
                                <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-sm font-medium text-red-700">
                                  {request.paymentMethod === 'PIX' ? 'Fora do prazo' : 'Vencida'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-warning-100 px-2 py-0.5 text-sm font-medium text-warning-700">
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
          </div>
        )}
      </div>

      {/* Informações Principais - Grid Responsivo */}
      <div className="grid gap-4 md:gap-5 md:grid-cols-2">
        {/* Coluna Esquerda - Metadados */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <span 
              className="inline-flex items-center gap-1 rounded-lg border border-japhub-gray-light bg-white px-2 py-1 text-sm font-medium text-japhub-gray-medium shadow-sm transition-colors hover:border-japhub-gray-medium/30 hover:bg-japhub-gray-light md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm cursor-help"
              title={request.requester?.name ?? 'Solicitante'}
            >
              <User className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
              <span className="truncate max-w-[100px] md:max-w-[120px]">{request.requester?.name ?? 'Solicitante'}</span>
            </span>
            <span 
              className="inline-flex items-center gap-1 rounded-lg border border-japhub-gray-light bg-white px-2 py-1 text-sm font-medium text-japhub-gray-medium shadow-sm transition-colors hover:border-japhub-gray-medium/30 hover:bg-japhub-gray-light md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm"
              title={`Centro de custo: ${request.costCenter}`}
            >
              <Building2 className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
              {request.costCenter}
            </span>
            {request.documentNumber && (
              <span 
                className="inline-flex items-center gap-1 rounded-lg border border-japhub-gray-light bg-white px-2 py-1 text-sm font-medium text-japhub-gray-medium shadow-sm transition-colors hover:border-japhub-gray-medium/30 hover:bg-japhub-gray-light md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm"
                title={`Documento: ${request.documentNumber}`}
              >
                <PenTool className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
                {request.documentNumber}
              </span>
            )}
            {request.attachments && request.attachments.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-info-200 bg-info-50 px-2 py-1 text-sm font-semibold text-info-700 shadow-sm transition-colors hover:bg-info-100 hover:border-info-300 md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm">
                <FileText className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
                {request.attachments.length} anexo{request.attachments.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Coluna Direita - Valores e Status */}
        <div className="relative overflow-hidden rounded-lg border-2 border-japhub-gray-light bg-gradient-to-br from-white via-white to-japhub-gray-light/60 p-3 shadow-md md:rounded-xl md:p-4">
          {/* Decorações sutis nos cantos */}
          <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-info-100/30 blur-2xl md:-right-6 md:-top-6 md:h-20 md:w-20" aria-hidden="true" />
          <div className="absolute -left-3 -bottom-3 h-12 w-12 rounded-full bg-japhub-gray-light/20 blur-xl md:h-16 md:w-16" aria-hidden="true" />
          
          <dl className="relative space-y-3">
            {/* Valor Principal - Destacado */}
            <div className="space-y-1 border-b border-japhub-gray-light pb-3">
              <dt className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">Valor</dt>
              <dd className="text-xl font-bold text-japhub-text md:text-2xl">
                {formattedAmount}
              </dd>
            </div>
            
            {/* Informações Secundárias */}
            <div className="space-y-2">
              {(request.supplierName || request.physicalPersonName) && (
                <div className="flex items-center justify-between rounded-lg bg-white/60 px-2 py-1 md:px-2.5 md:py-1.5">
                  <dt className="flex items-center gap-1 text-sm font-medium text-japhub-gray-medium md:gap-1.5">
                    <Building2 className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
                    {request.physicalPersonName && !request.supplierName ? 'Pessoa Física' : 'Fornecedor'}
                  </dt>
                  <dd className="text-sm font-semibold text-japhub-text truncate max-w-[100px] md:max-w-[120px]" title={request.supplierName || request.physicalPersonName || ''}>
                    {request.supplierName || request.physicalPersonName}
                  </dd>
                </div>
              )}
              {/* Mostrar data da próxima parcela ou data programada */}
              {installmentInfo?.nextInstallment?.dueDate ? (
                <div className="flex items-center justify-between rounded-lg bg-warning-50/60 px-2 py-1 md:px-2.5 md:py-1.5 border border-warning-200/50">
                  <dt className="flex items-center gap-1 text-sm font-medium text-warning-700 md:gap-1.5">
                    <Calendar className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
                    Próxima parcela
                  </dt>
                  <dd className="text-sm font-semibold text-warning-800">
                    {formatDateLocal(installmentInfo.nextInstallment.dueDate)}
                  </dd>
                </div>
              ) : formattedScheduledDate ? (
                <div className="flex items-center justify-between rounded-lg bg-white/60 px-2 py-1 md:px-2.5 md:py-1.5">
                  <dt className="flex items-center gap-1 text-sm font-medium text-japhub-gray-medium md:gap-1.5">
                    <Calendar className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
                    Programado
                  </dt>
                  <dd className="text-sm font-semibold text-japhub-text">
                    {formattedScheduledDate}
                  </dd>
                </div>
              ) : null}
            </div>
            
            {/* Status de Aprovação */}
            {(lastBudget || lastCompliance) && (
              <div className="space-y-2 border-t border-japhub-gray-light pt-3">
                {lastBudget && (
                  <div className="flex items-center justify-between rounded-lg bg-japhub-gray-light/80 px-2 py-1 text-sm md:px-2.5 md:py-1.5">
                    <span className="font-medium text-japhub-gray-medium">Orçamento</span>
                    <span className="font-semibold text-japhub-text">{lastBudget.status}</span>
                  </div>
                )}
                {lastCompliance && (
                  <div className="flex items-center justify-between rounded-lg bg-japhub-gray-light/80 px-2 py-1 text-sm md:px-2.5 md:py-1.5">
                    <span className="font-medium text-japhub-gray-medium">Compliance</span>
                    <span className="font-semibold text-japhub-text">{lastCompliance.status}</span>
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

