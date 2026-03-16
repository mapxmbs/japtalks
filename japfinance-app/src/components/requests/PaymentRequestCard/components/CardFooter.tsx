import { memo, useState, useRef, useEffect, useMemo } from 'react';
import { PaymentRequest } from '../../../../services/types';
import { FileText, X, Edit, MoreVertical, Clock, ChevronDown, ChevronUp, Send, Trash2 } from 'lucide-react';
import { Button } from '../../../ui/Button';
import { PaymentRequestCardProgress } from '../../PaymentRequestCardProgress';
import { usePaymentRequestDisplay } from '../hooks/usePaymentRequestDisplay';
import { ViewContext } from './ContextualInfoSection';
import { getUser } from '@japhub/shared';

interface CardFooterProps {
  request: PaymentRequest;
  display: ReturnType<typeof usePaymentRequestDisplay>;
  onOpenDetails: () => void;
  onViewHistory?: () => void;
  onCancel: () => void;
  onEdit: () => void;
  onEditPayment?: () => void;
  onSubmitDraft?: () => void;
  onDeleteDraft?: () => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
  hidePrimaryAction?: boolean;
  isPrimaryActionLoading?: boolean;
  viewContext?: ViewContext;
}

export const CardFooter = memo(({
  request,
  display,
  onOpenDetails,
  onViewHistory,
  onCancel,
  onEdit,
  onEditPayment,
  onSubmitDraft,
  onDeleteDraft,
  onPrimaryAction,
  primaryActionLabel,
  hidePrimaryAction = false,
  isPrimaryActionLoading = false,
  viewContext,
}: CardFooterProps) => {
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  // Fechar menu ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setShowActionsMenu(false);
      }
    };

    if (showActionsMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showActionsMenu]);

  // Verificar se o usuário é administrador
  const user = getUser();
  const isAdmin = user?.role === 'admin';

  // Verificar se há schedule ativo (SCHEDULED ou PAID)
  const hasActiveSchedule = request?.schedules?.some(
    (schedule) => schedule.status === 'SCHEDULED' || schedule.status === 'PAID'
  ) ?? false;

  // Verificar se compliance está aprovado
  const isComplianceApproved = request?.complianceReviews?.[0]?.status === 'APPROVED';

  const hasEditAction = useMemo(
    () => {
      // Não mostrar opção de editar na aba compliance
      if (viewContext === 'compliance') return false;
      
      // Na página de pagamentos realizados, não mostrar "Editar" normal (só "Editar Pagamento")
      if (viewContext === 'paid') return false;
      
      // Solicitações canceladas nunca podem ser editadas
      if (request.status === 'CANCELED') return false;

      // Administradores podem editar em todas as etapas (exceto CANCELED)
      if (isAdmin) return true;

      // Usuários normais: restrições originais
      return (
        request.status !== 'PAID' &&
        request.status !== 'CLOSED' &&
        // Não permitir editar se compliance aprovado E schedule ativo
        !(isComplianceApproved && hasActiveSchedule)
      );
    },
    [request.status, request.complianceReviews, request.schedules, viewContext, isAdmin, isComplianceApproved, hasActiveSchedule]
  );

  const hasCancelAction = useMemo(
    () =>
      request.status !== 'CANCELED' &&
      request.status !== 'PAID' &&
      request.status !== 'CLOSED',
    [request.status]
  );

  const hasHistory = !!onViewHistory;
  // Para página de pagamentos realizados, permitir editar pagamento se estiver pago
  const hasEditPaymentAction = viewContext === 'paid' && 
    (request.status === 'PAID' || request.status === 'CLOSED' || 
     (request.installments && request.installments.some(i => i.paidAt))) &&
    !!onEditPayment;
  
  const secondaryActionsCount =
    (hasEditAction ? 1 : 0) + 
    (hasEditPaymentAction ? 1 : 0) +
    (hasCancelAction ? 1 : 0) + 
    1 + 
    (hasHistory ? 1 : 0);

  return (
    <footer className="flex flex-col gap-2 pt-3 border-t border-neutral-100">
      {/* Informações e Ações - Layout Horizontal Compacto */}
      <div className="flex items-center justify-between gap-3">
        {/* Informações Secundárias - Compactas */}
        <div className="flex items-center gap-3 text-xs text-neutral-500 flex-1 min-w-0">
          <span className="truncate">
            {display.createdAt}
          </span>
          {request.attachments && request.attachments.length > 0 && (
            <>
              <span className="text-neutral-300">•</span>
              <span className="inline-flex items-center gap-1 text-blue-600">
                <FileText className="h-3 w-3" />
                <span>{request.attachments.length}</span>
              </span>
            </>
          )}
        </div>
        
        {/* Ações Secundárias - Compactas */}
        {secondaryActionsCount > 0 && (
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {secondaryActionsCount > 2 ? (
            <div className="relative flex-shrink-0" ref={actionsMenuRef}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="gap-1 flex-shrink-0 px-2 text-neutral-600 hover:text-japhub-text hover:bg-neutral-100"
                aria-label="Mais ações"
                aria-expanded={showActionsMenu}
              >
                <MoreVertical className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              </Button>
              {showActionsMenu && (
                <div
                  className="absolute right-0 bottom-full mb-2 z-10 w-48 rounded-lg border border-neutral-200 bg-white shadow-lg py-1 animate-fade-in"
                  role="menu"
                >
                  <button
                    onClick={() => {
                      onOpenDetails();
                      setShowActionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-japhub-gray-medium hover:bg-neutral-50 flex items-center gap-2"
                    role="menuitem"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Ver Detalhes
                  </button>
                  {onViewHistory && (
                    <button
                      onClick={() => {
                        onViewHistory();
                        setShowActionsMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-japhub-gray-medium hover:bg-neutral-50 flex items-center gap-2"
                      role="menuitem"
                    >
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      Ver Histórico
                    </button>
                  )}
                  {hasEditAction && (
                    <button
                      onClick={() => {
                        onEdit();
                        setShowActionsMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-info-600 hover:bg-info-50 flex items-center gap-2"
                      role="menuitem"
                    >
                      <Edit className="h-4 w-4" aria-hidden="true" />
                      Editar
                    </button>
                  )}
                  {hasEditPaymentAction && (
                    <button
                      onClick={() => {
                        onEditPayment?.();
                        setShowActionsMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-info-600 hover:bg-info-50 flex items-center gap-2"
                      role="menuitem"
                    >
                      <Edit className="h-4 w-4" aria-hidden="true" />
                      Editar Pagamento
                    </button>
                  )}
                  {hasCancelAction && (
                    <button
                      onClick={() => {
                        onCancel();
                        setShowActionsMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-error-600 hover:bg-error-50 flex items-center gap-2"
                      role="menuitem"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      Cancelar
                    </button>
                  )}
                </div>
              )}
            </div>
            ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={onOpenDetails}
                className="px-2"
                aria-label="Ver detalhes"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
              </Button>
              {onViewHistory && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onViewHistory}
                  className="px-2"
                  aria-label="Ver histórico"
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
              {hasEditAction && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onEdit}
                  className="px-2 text-info-600 hover:bg-info-50"
                  aria-label="Editar solicitação"
                >
                  <Edit className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
              {hasEditPaymentAction && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onEditPayment}
                  className="px-2 text-info-600 hover:bg-info-50"
                  aria-label="Editar pagamento"
                >
                  <Edit className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
              {hasCancelAction && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onCancel}
                  className="px-2 text-error-600 hover:bg-error-50"
                  aria-label="Cancelar solicitação"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </>
          )}
          </div>
        )}
      </div>
      
      {/* Ações específicas para rascunho */}
      {request.status === 'DRAFT' && (onSubmitDraft || onDeleteDraft || onEdit) ? (
        <div className="flex items-center gap-2">
          {onEdit && (
            <Button
              size="md"
              variant="outline"
              onClick={onEdit}
              className="flex-1 font-semibold"
              aria-label="Continuar editando rascunho"
            >
              <Edit className="h-4 w-4 mr-1.5" />
              Continuar
            </Button>
          )}
          {onSubmitDraft && (
            <Button
              size="md"
              onClick={onSubmitDraft}
              isLoading={isPrimaryActionLoading}
              disabled={isPrimaryActionLoading}
              className="flex-1 font-semibold shadow-sm hover:shadow-md"
              aria-label="Submeter rascunho"
            >
              <Send className="h-4 w-4 mr-1.5" />
              Submeter
            </Button>
          )}
          {onDeleteDraft && (
            <Button
              size="md"
              variant="ghost"
              onClick={onDeleteDraft}
              className="px-3 text-error-600 hover:bg-error-50"
              aria-label="Excluir rascunho"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* CTA Primário - Compacto mas Destacado */}
          {!hidePrimaryAction && (
            <Button
              size="md"
              onClick={onPrimaryAction}
              isLoading={isPrimaryActionLoading}
              disabled={isPrimaryActionLoading}
              className="w-full font-semibold shadow-sm hover:shadow-md active:shadow-sm transition-all duration-200 active:scale-[0.98]"
              aria-label={primaryActionLabel}
            >
              {primaryActionLabel}
            </Button>
          )}
        </>
      )}
    </footer>
  );
}, (prevProps, nextProps) => {
  // Se isPrimaryActionLoading mudou, deve re-renderizar (retornar false)
  if (prevProps.isPrimaryActionLoading !== nextProps.isPrimaryActionLoading) {
    return false; // false = props diferentes = re-renderizar
  }
  
  // Outras comparações
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.request.status === nextProps.request.status &&
    prevProps.hidePrimaryAction === nextProps.hidePrimaryAction &&
    prevProps.viewContext === nextProps.viewContext
  );
});

CardFooter.displayName = 'CardFooter';

