import { memo, useState } from 'react';
import { PaymentRequest, PaymentSchedule } from '../../../services/types';
import { usePaymentRequestState } from './hooks/usePaymentRequestState';
import { usePaymentRequestDisplay } from './hooks/usePaymentRequestDisplay';
import { usePaymentRequestActions } from '../hooks/usePaymentRequestActions';
import { CardHeader } from './components/CardHeader';
import { CardBody } from './components/CardBody';
import { CardFooter } from './components/CardFooter';
import { ViewContext } from './components/ContextualInfoSection';

export interface PaymentRequestCardProps {
  request: PaymentRequest;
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
  primaryActionLabel?: string; // Label customizado para o botão primário (sobrescreve o gerado pelo hook)
  viewContext?: ViewContext; // Contexto de visualização para exibir informações relevantes
}

/**
 * PaymentRequestCard - Card de exibição de solicitação de pagamento
 * 
 * Componente principal para exibir informações de uma solicitação de pagamento
 * em formato de card minimalista e responsivo.
 * 
 * @example
 * ```tsx
 * <PaymentRequestCard
 *   request={paymentRequest}
 *   onOpenDetails={(req) => openModal(req)}
 *   onSchedule={(req) => schedulePayment(req)}
 * />
 * ```
 */
const PaymentRequestCardComponent = ({
  request,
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
  // Hooks consolidados para estado e display
  const state = usePaymentRequestState(request);
  const display = usePaymentRequestDisplay(request);
  const actions = usePaymentRequestActions({
    request,
    onCompliance,
    onSchedule,
    onExecute,
    onOpenDetails,
  });
  
  // Usar label customizado se fornecido, senão usar o do hook
  const primaryActionLabel = customPrimaryActionLabel || actions.primaryAction.label;
  
  // Se houver label customizado, usar onExecute ou onSchedule como handler (se disponível)
  // Isso permite sobrescrever o comportamento padrão do hook
  const primaryActionHandler = customPrimaryActionLabel 
    ? (() => {
        // Se houver onExecute, usar ele (passando schedule vazio se necessário)
        if (onExecute) {
          return () => {
            const schedule = request.schedules?.[0];
            onExecute(schedule || {} as PaymentSchedule, request);
          };
        }
        // Se não houver onExecute mas houver onSchedule, usar ele
        if (onSchedule) {
          return () => onSchedule(request);
        }
        // Fallback para o handler do hook
        return actions.primaryAction.handler;
      })()
    : actions.primaryAction.handler;

  const [isHovered, setIsHovered] = useState(false);

  const isDraft = request.status === 'DRAFT';

  // Determinar classes CSS baseadas no estado - Design minimalista moderno
  const cardClasses = isDraft
    ? 'border-l-4 border-l-neutral-400 bg-neutral-50/50 shadow-sm border-dashed'
    : state.isCritical
    ? 'border-l-4 border-l-warning-500 bg-white shadow-sm'
    : state.isRejected
    ? 'border-l-4 border-l-error-500 bg-white shadow-sm'
    : 'bg-white shadow-sm';

  return (
    <article
      className={`rounded-lg border border-neutral-200 p-4 transition-all duration-200 ${cardClasses} hover:shadow-sm hover:border-neutral-300`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="article"
      aria-labelledby={`request-${request.id}-title`}
    >
      <div className="flex flex-col gap-3">
        <CardHeader request={request} />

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
    </article>
  );
};

PaymentRequestCardComponent.displayName = 'PaymentRequestCard';

/**
 * PaymentRequestCard memoizado com comparação customizada otimizada
 * para evitar re-renders desnecessários
 * 
 * Compara apenas os campos relevantes que afetam a renderização:
 * - ID (identidade do objeto)
 * - Status (afeta visual e ações)
 * - updatedAt (indica mudanças recentes)
 * - Campos de loading/actions (afetam UI)
 */
export const PaymentRequestCard = memo(
  PaymentRequestCardComponent,
  (prevProps, nextProps) => {
    // Comparação rápida: se é o mesmo objeto, não re-renderizar
    if (prevProps.request === nextProps.request) {
      return true; // Mesmo objeto = não re-renderizar
    }

    // Comparação de campos críticos que afetam renderização
    const loadingChanged = prevProps.isPrimaryActionLoading !== nextProps.isPrimaryActionLoading;
    const statusChanged = prevProps.request.status !== nextProps.request.status;
    const requestIdChanged = prevProps.request.id !== nextProps.request.id;
    const updatedAtChanged = prevProps.request.updatedAt !== nextProps.request.updatedAt;
    const hideActionChanged = prevProps.hidePrimaryAction !== nextProps.hidePrimaryAction;
    const labelChanged = prevProps.primaryActionLabel !== nextProps.primaryActionLabel;
    const viewContextChanged = prevProps.viewContext !== nextProps.viewContext;
    
    // Campos que podem afetar visual mas são menos críticos
    const amountChanged = prevProps.request.grossAmount !== nextProps.request.grossAmount;
    const dueDateChanged = prevProps.request.dueDate !== nextProps.request.dueDate;
    
    // Se qualquer campo crítico mudou, re-renderizar
    if (
      loadingChanged ||
      labelChanged ||
      viewContextChanged ||
      requestIdChanged ||
      statusChanged ||
      updatedAtChanged ||
      hideActionChanged
    ) {
      return false; // false = props diferentes = re-renderizar
    }
    
    // Campos menos críticos: só re-renderizar se realmente mudaram
    if (amountChanged || dueDateChanged) {
      return false;
    }
    
    // Comparar callbacks (referências) - se mudaram, pode ser intencional
    const callbacksChanged = (
      prevProps.onOpenDetails !== nextProps.onOpenDetails ||
      prevProps.onViewHistory !== nextProps.onViewHistory ||
      prevProps.onCancel !== nextProps.onCancel ||
      prevProps.onEdit !== nextProps.onEdit ||
      prevProps.onCompliance !== nextProps.onCompliance ||
      prevProps.onSchedule !== nextProps.onSchedule ||
      prevProps.onExecute !== nextProps.onExecute
    );
    
    // Se callbacks mudaram mas nada mais, não re-renderizar (callbacks são estáveis)
    // A menos que seja o mesmo request com callbacks diferentes (raro)
    if (callbacksChanged && !requestIdChanged) {
      // Callbacks mudaram mas é o mesmo request - provavelmente não precisa re-renderizar
      // a menos que seja uma mudança intencional (ex: novo handler)
      return true; // Não re-renderizar por mudança de callback apenas
    }
    
    // Se chegou aqui, props são iguais (não re-renderizar)
    return true; // true = props iguais = não re-renderizar
  }
);

