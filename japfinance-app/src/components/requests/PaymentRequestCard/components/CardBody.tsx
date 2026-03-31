import { memo, useState } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { PaymentRequest } from '../../../../services/types';
import { CreditCard } from 'lucide-react';
import { usePaymentRequestDisplay } from '../hooks/usePaymentRequestDisplay';
import { useInstallmentInfo } from '../../hooks/useInstallmentInfo';
import { InstallmentTable } from './InstallmentTable';
import { ContextualInfoSection, ViewContext } from './ContextualInfoSection';
import { ComplianceFeedbackSection } from './ComplianceFeedbackSection';
import { ISSGuidesSection } from './ISSGuidesSection';

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  TED: 'TED',
  TRANSFER: 'Transferência',
  TEF: 'TEF',
  CARD: 'Cartão',
  ENCONTRO_DE_CONTAS: 'Encontro de contas',
  ARQUIVO_BANCARIO: 'Arquivo bancário',
  DINHEIRO: 'Dinheiro',
  DINHEIRO_LOGISTICA: 'Dinheiro logística',
};

interface CardBodyProps {
  request: PaymentRequest;
  display: ReturnType<typeof usePaymentRequestDisplay>;
  viewContext?: ViewContext;
  onEdit?: () => void;
}

export const CardBody = memo(({ request, display, viewContext, onEdit }: CardBodyProps) => {
  const dense = viewContext === 'compliance';
  const pillClass = dense
    ? 'inline-flex max-w-[160px] items-center truncate rounded bg-japhub-gray-light px-1.5 py-0.5 text-[11px] font-medium text-japhub-gray-medium'
    : 'inline-flex max-w-[180px] items-center truncate rounded-md bg-japhub-gray-light px-2 py-0.5 text-xs font-medium text-japhub-gray-medium';
  const [showInstallments, setShowInstallments] = useState(false);
  const installmentInfo = useInstallmentInfo(request);

  const paymentMethodLabel = request.paymentMethod
    ? PAYMENT_METHOD_LABELS[request.paymentMethod] || request.paymentMethod
    : null;

  const isPhysicalPerson = (() => {
    const itemNormalized = request.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
    return itemNormalized.includes('RPA') || itemNormalized.includes('PENSAO');
  })();

  const personOrSupplier = isPhysicalPerson && request.physicalPersonName
    ? request.physicalPersonName
    : request.supplierName || null;

  const pills: string[] = [];
  if (personOrSupplier) pills.push(personOrSupplier);
  if (request.costCenter) pills.push(request.costCenter);
  if (request.requester?.name) pills.push(request.requester.name);
  if (paymentMethodLabel) pills.push(paymentMethodLabel);
  if (request.documentNumber) pills.push(`#${request.documentNumber}`);
  if (request.expenseType || request.itemCategory) pills.push(request.expenseType || request.itemCategory || '');

  return (
    <section className="flex-1 min-w-0">
      {pills.length > 0 && (
        <div className={clsx('flex flex-wrap items-center', dense ? 'gap-1' : 'gap-1.5')}>
          {pills.map((pill, i) => (
            <span key={i} className={pillClass} title={pill}>
              {pill}
            </span>
          ))}
        </div>
      )}

      {installmentInfo && installmentInfo.total > 1 && (
        <div
          className={clsx(
            'flex items-center border-t border-japhub-gray-medium/15',
            dense ? 'mt-1.5 gap-2 pt-1.5' : 'mt-2 gap-3 pt-2',
          )}
        >
          <CreditCard className={clsx('flex-shrink-0 text-info-500', dense ? 'h-3.5 w-3.5' : 'h-4 w-4')} />
          <span className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.japhub.text.primary)}>
            {installmentInfo.paid}/{installmentInfo.total} parcelas
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-japhub-gray-medium/20 overflow-hidden max-w-[80px]">
            <div
              className="h-full rounded-full bg-success-500 transition-all duration-500"
              style={{ width: `${(installmentInfo.paid / installmentInfo.total) * 100}%` }}
            />
          </div>
          {installmentInfo.nextInstallment && (
            <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>
              Prox: {new Date(installmentInfo.nextInstallment.dueDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
            </span>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); setShowInstallments(!showInstallments); }}
            className={clsx(DesignTokens.button.ghost, '!text-xs !px-2 !py-1')}
            type="button"
          >
            {showInstallments ? 'Ocultar' : 'Ver todas'}
          </button>
        </div>
      )}

      {showInstallments && installmentInfo && installmentInfo.allInstallments && (
        <div onClick={(e) => e.stopPropagation()}>
          <InstallmentTable installments={installmentInfo.allInstallments} />
        </div>
      )}

      <ISSGuidesSection request={request} viewContext={viewContext} />
      <ContextualInfoSection request={request} viewContext={viewContext} />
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
