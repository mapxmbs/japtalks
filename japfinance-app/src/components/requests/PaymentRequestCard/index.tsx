import { memo, useCallback } from 'react';
import clsx from 'clsx';
import { ChevronDown, AlertCircle, FileCheck, Calendar, Building2, CreditCard, Paperclip } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import { PaymentRequest, PaymentSchedule } from '../../../services/types';
import { usePaymentRequestDisplay } from './hooks/usePaymentRequestDisplay';
import { usePaymentRequestActions } from '../hooks/usePaymentRequestActions';
import { usePaymentRequestUrgency } from '../hooks/usePaymentRequestUrgency';
import { CardBody } from './components/CardBody';
import { CardFooter } from './components/CardFooter';
import { ViewContext } from './components/ContextualInfoSection';
import { getDisplayStatus, getStatusStyle } from '../../../utils/status';
import { formatDateLocal } from '../../../utils/transformers';
import { StatusBadge } from '../../ui/StatusBadge';

export interface PaymentRequestCardProps {
  request: PaymentRequest;
  expanded?: boolean;
  onToggle?: () => void;
  onCompliance?: (request: PaymentRequest) => void;
  onSchedule?: (request: PaymentRequest) => void;
  onExecute?: (schedule: PaymentSchedule, request: PaymentRequest) => void;
  onOpenDetails?: (request: PaymentRequest) => void;
  onViewHistory?: (request: PaymentRequest) => void;
  onCancel?: (request: PaymentRequest) => void;
  onEdit?: (request: PaymentRequest) => void;
  onEditPayment?: (request: PaymentRequest) => void;
  onSubmitDraft?: (request: PaymentRequest) => void;
  onDeleteDraft?: (request: PaymentRequest) => void;
  hidePrimaryAction?: boolean;
  isPrimaryActionLoading?: boolean;
  primaryActionLabel?: string;
  viewContext?: ViewContext;
}

const BORDER_BY_TONE: Record<string, string> = {
  positive: 'border-l-success-500',
  warning: 'border-l-warning-500',
  error: 'border-l-error-500',
  info: 'border-l-info-500',
  neutral: 'border-l-japhub-gray-medium',
};

const PAYMENT_METHOD_SHORT: Record<string, string> = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  TED: 'TED',
  TRANSFER: 'Transf.',
  TEF: 'TEF',
  CARD: 'Cartão',
  ENCONTRO_DE_CONTAS: 'Enc. contas',
  ARQUIVO_BANCARIO: 'Arq. bancário',
  DINHEIRO: 'Dinheiro',
  DINHEIRO_LOGISTICA: 'Din. logística',
};

const PaymentRequestCardComponent = ({
  request,
  expanded = false,
  onToggle,
  onCompliance,
  onSchedule,
  onExecute,
  onOpenDetails,
  onViewHistory,
  onCancel,
  onEdit,
  onEditPayment,
  onSubmitDraft,
  onDeleteDraft,
  hidePrimaryAction = false,
  isPrimaryActionLoading = false,
  primaryActionLabel: customPrimaryActionLabel,
  viewContext,
}: PaymentRequestCardProps) => {
  const display = usePaymentRequestDisplay(request);
  const actions = usePaymentRequestActions({
    request,
    onCompliance,
    onSchedule,
    onExecute,
    onOpenDetails,
  });
  const urgency = usePaymentRequestUrgency(request);

  const primaryActionLabel = customPrimaryActionLabel || actions.primaryAction.label;

  const primaryActionHandler = customPrimaryActionLabel
    ? (() => {
        if (onExecute) {
          return () => {
            const schedule = request.schedules?.[0];
            onExecute(schedule || {} as PaymentSchedule, request);
          };
        }
        if (onSchedule) {
          return () => onSchedule(request);
        }
        return actions.primaryAction.handler;
      })()
    : actions.primaryAction.handler;

  const displayStatus = getDisplayStatus(request);
  const statusStyle = getStatusStyle(displayStatus);
  const borderColor = BORDER_BY_TONE[statusStyle.tone] || BORDER_BY_TONE.neutral;

  const itemName = request.item
    || request.expenseItem?.item
    || display.title
    || 'Solicitação de pagamento';

  const isPhysicalPerson = (() => {
    const itemNormalized = request.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
    return itemNormalized.includes('RPA') || itemNormalized.includes('PENSAO');
  })();

  const supplierLabel = isPhysicalPerson && request.physicalPersonName
    ? request.physicalPersonName
    : request.supplierName || null;

  const dueDateString = request.dueDate
    || request.installments?.[0]?.dueDate
    || null;

  const formattedDueDate = dueDateString
    ? formatDateLocal(dueDateString)
    : null;

  const paymentMethod = request.paymentMethod
    ? PAYMENT_METHOD_SHORT[request.paymentMethod] || request.paymentMethod
    : null;

  const attachmentsCount = request.attachments?.length ?? 0;

  const handleCardClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a') || target.closest('[role="menu"]')) {
      return;
    }
    onToggle?.();
  }, [onToggle]);

  return (
    <article
      className={clsx(
        'rounded-xl bg-white border-l-[3px] cursor-pointer',
        'transition-all duration-200',
        expanded
          ? 'shadow-card-hover ring-1 ring-japhub-gray-light/60'
          : 'shadow-card hover:shadow-card-hover',
        borderColor,
      )}
      role="article"
      aria-labelledby={`request-${request.id}-title`}
      onClick={handleCardClick}
    >
      <div className="px-3 py-2.5">
        {/* Linha 1: Status + Código + Tags + Valor */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <StatusBadge value={displayStatus} size="md" />
            {urgency && (
              <span className={clsx(
                'inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-xs font-medium border',
                urgency.className,
              )}>
                {urgency.label}
              </span>
            )}
            {request.isUnplannedExpense && (
              <span className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-xs font-medium border bg-warning-50/60 text-warning-700 border-warning-200/80">
                <AlertCircle className="h-3 w-3" />
                N/P
              </span>
            )}
            {request.invoiceLaunched && (
              <span className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-xs font-medium border bg-success-50/60 text-success-700 border-success-200/80">
                <FileCheck className="h-3 w-3" />
                NF
              </span>
            )}
            <span className="font-sans tabular-nums text-xs text-japhub-gray-medium/70 flex-shrink-0">
              #{request.id.slice(-6).toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={clsx('text-base font-bold tabular-nums', DesignTokens.japhub.text.primary)}>
              {display.amount}
            </span>
            <ChevronDown
              className={clsx(
                'h-4 w-4 transition-transform duration-200',
                expanded ? 'rotate-180 text-japhub-gray-dark' : 'text-japhub-gray-medium/70',
              )}
              strokeWidth={2}
            />
          </div>
        </div>

        {/* Linha 2: Item name */}
        <h3
          className={clsx('font-sans text-sm font-semibold truncate leading-snug', DesignTokens.japhub.text.primary)}
          title={itemName}
          id={`request-${request.id}-title`}
        >
          {itemName}
        </h3>

        {/* Linha 3: Metadata compacta */}
        <div className={clsx('flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 leading-tight', DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
          {supplierLabel && (
            <span className="inline-flex items-center gap-1 truncate max-w-[200px]" title={supplierLabel}>
              <Building2 className="h-3 w-3 flex-shrink-0 text-japhub-gray-medium/70" />
              {supplierLabel}
            </span>
          )}
          {formattedDueDate && (
            <span className="inline-flex items-center gap-1 flex-shrink-0">
              <Calendar className="h-3 w-3 text-japhub-gray-medium/70" />
              {formattedDueDate}
            </span>
          )}
          {paymentMethod && (
            <span className="inline-flex items-center gap-1 flex-shrink-0">
              <CreditCard className="h-3 w-3 text-japhub-gray-medium/70" />
              {paymentMethod}
            </span>
          )}
          {request.costCenter && (
            <span className="hidden sm:inline-flex items-center truncate max-w-[120px]" title={request.costCenter}>
              {request.costCenter}
            </span>
          )}
          {attachmentsCount > 0 && (
            <span className="inline-flex items-center gap-0.5 flex-shrink-0">
              <Paperclip className="h-3 w-3 text-japhub-gray-medium/70" />
              {attachmentsCount}
            </span>
          )}
        </div>
      </div>

      {/* Conteúdo expandido */}
      {expanded && (
        <div className="border-t border-japhub-gray-light px-3 pb-2.5 pt-2 animate-fade-in">
          <div className="flex flex-col gap-2">
            <CardBody
              request={request}
              display={display}
              viewContext={viewContext}
              onEdit={onEdit ? () => onEdit(request) : undefined}
            />

            <CardFooter
              request={request}
              display={display}
              onOpenDetails={() => onOpenDetails?.(request)}
              onViewHistory={() => onViewHistory?.(request)}
              onCancel={() => onCancel?.(request)}
              onEdit={() => onEdit?.(request)}
              onEditPayment={() => onEditPayment?.(request)}
              onSubmitDraft={onSubmitDraft ? () => onSubmitDraft(request) : undefined}
              onDeleteDraft={onDeleteDraft ? () => onDeleteDraft(request) : undefined}
              onPrimaryAction={primaryActionHandler}
              primaryActionLabel={primaryActionLabel}
              hidePrimaryAction={hidePrimaryAction}
              isPrimaryActionLoading={isPrimaryActionLoading}
              viewContext={viewContext}
            />
          </div>
        </div>
      )}
    </article>
  );
};

PaymentRequestCardComponent.displayName = 'PaymentRequestCard';

export const PaymentRequestCard = memo(
  PaymentRequestCardComponent,
  (prevProps, nextProps) => {
    if (prevProps.request === nextProps.request && prevProps.expanded === nextProps.expanded) {
      return true;
    }

    const expandedChanged = prevProps.expanded !== nextProps.expanded;
    const loadingChanged = prevProps.isPrimaryActionLoading !== nextProps.isPrimaryActionLoading;
    const statusChanged = prevProps.request.status !== nextProps.request.status;
    const requestIdChanged = prevProps.request.id !== nextProps.request.id;
    const updatedAtChanged = prevProps.request.updatedAt !== nextProps.request.updatedAt;
    const hideActionChanged = prevProps.hidePrimaryAction !== nextProps.hidePrimaryAction;
    const labelChanged = prevProps.primaryActionLabel !== nextProps.primaryActionLabel;
    const viewContextChanged = prevProps.viewContext !== nextProps.viewContext;

    const amountChanged = prevProps.request.grossAmount !== nextProps.request.grossAmount;
    const dueDateChanged = prevProps.request.dueDate !== nextProps.request.dueDate;

    if (
      expandedChanged ||
      loadingChanged ||
      labelChanged ||
      viewContextChanged ||
      requestIdChanged ||
      statusChanged ||
      updatedAtChanged ||
      hideActionChanged
    ) {
      return false;
    }

    if (amountChanged || dueDateChanged) {
      return false;
    }

    return true;
  }
);
