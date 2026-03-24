import { memo, useState } from 'react';
import { PaymentRequest } from '../../../../services/types';
import { Package, Building2, User, FileText, Calendar, CreditCard, ChevronDown, ChevronUp, Layers } from 'lucide-react';
import { usePaymentRequestDisplay } from '../hooks/usePaymentRequestDisplay';
import { useInstallmentInfo } from '../../hooks/useInstallmentInfo';
import { InstallmentTable } from './InstallmentTable';
import { ContextualInfoSection, ViewContext } from './ContextualInfoSection';
import { ComplianceFeedbackSection } from './ComplianceFeedbackSection';
import { ISSGuidesSection } from './ISSGuidesSection';
import { formatCurrencyBRL } from '../../../../utils/transformers';

interface CardBodyProps {
  request: PaymentRequest;
  display: ReturnType<typeof usePaymentRequestDisplay>;
  viewContext?: ViewContext;
  onEdit?: () => void;
}

export const CardBody = memo(({ request, display, viewContext, onEdit }: CardBodyProps) => {
  const [showInstallments, setShowInstallments] = useState(false);
  const installmentInfo = useInstallmentInfo(request);

  // Verificar se é solicitação em lote
  const isBatchRequest = request.isBatchRequest && request.items && request.items.length > 0;
  const itemsCount = isBatchRequest ? (request.items?.length ?? 0) : 0;

  // Garantir que o nome do item seja exibido (prioridade: item direto > expenseItem.item > fallbacks)
  // Para solicitações em lote, mostrar resumo
  const itemName = isBatchRequest 
    ? `Solicitação em Lote (${itemsCount} ${itemsCount === 1 ? 'item' : 'itens'})`
    : (request.item || request.expenseItem?.item || display.title || 'Solicitação de pagamento');

  return (
    <section className="flex-1 min-w-0">
      {/* Layout Horizontal Compacto - Lista */}
      <div className="flex items-start justify-between gap-4">
        {/* Lado Esquerdo - Informações Principais */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* Item */}
          <div className="flex items-start gap-2">
            {isBatchRequest ? (
              <Layers className="h-4 w-4 text-info-500 mt-0.5 flex-shrink-0" />
            ) : (
              <Package className="h-4 w-4 text-neutral-400 mt-0.5 flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3
                  className="text-base font-semibold text-japhub-text leading-snug truncate"
                  title={itemName}
                  id={`request-${request.id}-title`}
                >
                  {itemName}
                </h3>
                {isBatchRequest && request.itemCompany && (
                  <span className="inline-flex items-center rounded-full bg-info-100 text-info-700 px-2 py-0.5 text-xs font-medium border border-info-200">
                    {request.itemCompany}
                  </span>
                )}
              </div>
              {isBatchRequest && request.items && request.items.length > 0 && (
                <p className="text-xs text-neutral-500 mt-0.5">
                  {request.items.slice(0, 2).map(item => item.item).join(', ')}
                  {request.items.length > 2 && ` +${request.items.length - 2} mais`}
                </p>
              )}
              {!isBatchRequest && display.description && display.description !== itemName && (
                <p
                  className="text-xs text-neutral-500 line-clamp-1 mt-0.5"
                  title={display.description}
                >
                  {display.description}
                </p>
              )}
            </div>
          </div>

          {/* Informações Secundárias - Horizontal Compacto */}
          <div className="flex items-center gap-4 flex-wrap text-xs text-neutral-600">
            {(() => {
              const itemNormalized = request.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
              const isRPA = itemNormalized.includes('RPA');
              const isPensaoAlimenticia = itemNormalized.includes('PENSAO') && itemNormalized.includes('ALIMENTICIA');
              const isPhysicalPersonItem = isRPA || isPensaoAlimenticia;
              
              if (isPhysicalPersonItem && request.physicalPersonName) {
                return (
                  <div className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-neutral-400" />
                    <span className="truncate max-w-[150px]">{request.physicalPersonName}</span>
                  </div>
                );
              }
              
              if (request.supplierName) {
                return (
                  <div className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-neutral-400" />
                    <span className="truncate max-w-[150px]">{request.supplierName}</span>
                  </div>
                );
              }
              
              return null;
            })()}
            {request.costCenter && (
              <div className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-neutral-400" />
                <span>{request.costCenter}</span>
              </div>
            )}
            {request.requester?.name && (
              <div className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-neutral-400" />
                <span className="truncate max-w-[120px]">{request.requester.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Lado Direito - Valor Total (Destaque) */}
        <div className="flex-shrink-0 text-right pl-4 border-l border-neutral-200">
          <div className="text-2xl font-bold text-japhub-text leading-none">
            {display.amount}
          </div>
          <div className="text-xs text-neutral-500 mt-0.5">Total</div>
        </div>
      </div>

      {/* Parcelas - Compacto */}
      {installmentInfo && installmentInfo.total > 1 && (
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-neutral-100">
          <CreditCard className="h-3.5 w-3.5 text-neutral-400" />
          <span className="text-xs text-neutral-600">
            {installmentInfo.paid}/{installmentInfo.total} parcelas {installmentInfo.paid === installmentInfo.total ? 'pagas' : 'pagas'}
          </span>
          {installmentInfo.nextInstallment && (
            <>
              <span className="text-xs text-neutral-400">•</span>
              <span className="text-xs text-neutral-600">
                Próxima: {installmentInfo.nextInstallment.isDownPayment ? 'Entrada' : `${installmentInfo.nextInstallment.installmentNumber}ª`} • {new Date(installmentInfo.nextInstallment.dueDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
              </span>
            </>
          )}
          <button
            onClick={() => setShowInstallments(!showInstallments)}
            className="ml-auto text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
            type="button"
          >
            {showInstallments ? 'Ocultar' : `Ver todas as parcelas (${installmentInfo.total})`}
          </button>
        </div>
      )}

      {/* Lista de parcelas expandível */}
      {showInstallments && installmentInfo && installmentInfo.allInstallments && (
        <InstallmentTable installments={installmentInfo.allInstallments} />
      )}

      {/* Seção de guias de ISS (quando aplicável) */}
      <ISSGuidesSection request={request} viewContext={viewContext} />

      {/* Seção de informações contextuais */}
      <ContextualInfoSection request={request} viewContext={viewContext} />
      
      {/* Seção de feedback de compliance (para usuários quando rejeitado/pendente) */}
      <ComplianceFeedbackSection request={request} onEdit={onEdit} viewContext={viewContext} />
    </section>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.viewContext === nextProps.viewContext &&
    prevProps.onEdit === nextProps.onEdit
  );
});

CardBody.displayName = 'CardBody';

