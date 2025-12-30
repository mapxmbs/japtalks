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

  // Determinar classes CSS baseadas no estado - Design minimalista moderno
  const cardClasses = state.isCritical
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

        <CardBody request={request} display={display} viewContext={viewContext} />

        <CardFooter
          request={request}
          display={display}
          onOpenDetails={() => onOpenDetails?.(request)}
          onViewHistory={() => onViewHistory?.(request)}
          onCancel={() => onCancel?.(request)}
          onEdit={() => onEdit?.(request)}
          onPrimaryAction={primaryActionHandler}
          primaryActionLabel={primaryActionLabel}
          hidePrimaryAction={hidePrimaryAction}
          isPrimaryActionLoading={isPrimaryActionLoading}
        />
      </div>
    </article>
  );
};

PaymentRequestCardComponent.displayName = 'PaymentRequestCard';

/**
 * PaymentRequestCard memoizado com comparação customizada
 * para evitar re-renders desnecessários
 */
export const PaymentRequestCard = memo(
  PaymentRequestCardComponent,
  (prevProps, nextProps) => {
    // Comparação customizada: retorna true se props são iguais (não re-renderizar)
    // IMPORTANTE: Se isPrimaryActionLoading mudou, deve re-renderizar (retornar false)
    const loadingChanged = prevProps.isPrimaryActionLoading !== nextProps.isPrimaryActionLoading;
    const statusChanged = prevProps.request.status !== nextProps.request.status;
    const requestChanged = prevProps.request.id !== nextProps.request.id;
    const hideActionChanged = prevProps.hidePrimaryAction !== nextProps.hidePrimaryAction;
    const labelChanged = prevProps.primaryActionLabel !== nextProps.primaryActionLabel;
    const viewContextChanged = prevProps.viewContext !== nextProps.viewContext;
    
    // Se loading, label ou viewContext mudou, SEMPRE re-renderizar
    if (loadingChanged || labelChanged || viewContextChanged) {
      return false; // false = props diferentes = re-renderizar
    }
    
    // Outras comparações
    const propsEqual = (
      !requestChanged &&
      !statusChanged &&
      !hideActionChanged
    );
    
    return propsEqual; // true = props iguais = não re-renderizar
  }
);

