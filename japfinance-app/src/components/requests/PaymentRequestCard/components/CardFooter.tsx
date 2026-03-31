import { memo, useState, useRef, useEffect, useMemo } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { PaymentRequest } from '../../../../services/types';
import { FileText, X, Edit, MoreVertical, Clock, Send, Trash2, Paperclip } from 'lucide-react';
import { Button } from '../../../ui/Button';
import { usePaymentRequestDisplay } from '../hooks/usePaymentRequestDisplay';
import { ViewContext } from './ContextualInfoSection';
import { getUser } from '@japhub/shared';

interface CardFooterProps {
  request: PaymentRequest;
  display: ReturnType<typeof usePaymentRequestDisplay>;
  onOpenDetails?: () => void;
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
  const actionsMenuRef = useRef<HTMLDivElement>(null);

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

  const user = getUser();
  const isAdmin = user?.role === 'admin';

  const hasActiveSchedule = request?.schedules?.some(
    (schedule) => schedule.status === 'SCHEDULED' || schedule.status === 'PAID'
  ) ?? false;

  const isComplianceApproved = request?.complianceReviews?.[0]?.status === 'APPROVED';

  const hasEditAction = useMemo(
    () => {
      if (viewContext === 'compliance') return false;
      if (viewContext === 'paid') return false;
      if (request.status === 'CANCELED') return false;
      if (isAdmin) return true;
      return (
        request.status !== 'PAID' &&
        request.status !== 'CLOSED' &&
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
  const hasEditPaymentAction = viewContext === 'paid' &&
    (request.status === 'PAID' || request.status === 'CLOSED' ||
     (request.installments && request.installments.some(i => i.paidAt))) &&
    !!onEditPayment;

  const attachmentsCount = request.attachments?.length ?? 0;
  const denseFooter = viewContext === 'compliance';

  const menuItemClass = clsx(
    'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors',
    'hover:bg-japhub-gray-light/60',
  );

  return (
    <footer
      className={clsx(
        'flex items-center justify-between border-t border-japhub-gray-medium/15',
        denseFooter ? 'mt-1.5 gap-2 pt-1.5' : 'mt-2 gap-4 pt-2',
      )}
    >
      <div
        className={clsx(
          'flex min-w-0 items-center',
          denseFooter ? 'gap-2 text-[11px]' : 'gap-3 text-xs',
          DesignTokens.japhub.text.secondary,
        )}
      >
        <span className="tabular-nums font-medium">{display.createdAt}</span>
        {attachmentsCount > 0 && (
          <>
            <span className="text-japhub-gray-medium/40">·</span>
            <span className="inline-flex items-center gap-1 text-japhub-gray-medium">
              <Paperclip className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="font-medium">{attachmentsCount}</span>
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {request.status === 'DRAFT' && (onSubmitDraft || onDeleteDraft || onEdit) ? (
          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                onClick={(e) => { e.stopPropagation(); onEdit(); }}
                className={clsx(DesignTokens.button.secondary, '!text-xs !px-3 !py-1.5 !min-h-8 !rounded-lg')}
                aria-label="Continuar editando rascunho"
              >
                <Edit className="h-3.5 w-3.5" />
                Continuar
              </button>
            )}
            {onSubmitDraft && (
              <Button
                size="sm"
                onClick={(e: React.MouseEvent) => { e.stopPropagation(); onSubmitDraft(); }}
                isLoading={isPrimaryActionLoading}
                disabled={isPrimaryActionLoading}
                className={clsx('!text-xs !h-8 !px-3 !rounded-lg !bg-japhub-gray-dark !text-white hover:!bg-japhub-gray-dark/90')}
                aria-label="Submeter rascunho"
              >
                <Send className="h-3.5 w-3.5" />
                Submeter
              </Button>
            )}
            {onDeleteDraft && (
              <button
                onClick={(e) => { e.stopPropagation(); onDeleteDraft(); }}
                className={clsx(DesignTokens.button.danger, '!text-xs !px-2 !py-1.5 !min-h-8 !rounded-lg')}
                aria-label="Excluir rascunho"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ) : (
          <>
            {onOpenDetails && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onOpenDetails(); }}
                className={clsx(DesignTokens.button.ghost, '!text-xs !px-2.5 !py-1.5 !min-h-8 !rounded-lg')}
              >
                <FileText className="h-3.5 w-3.5" />
                Detalhes
              </button>
            )}

            {hasHistory && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onViewHistory!(); }}
                className={clsx(DesignTokens.button.ghost, '!text-xs !px-2.5 !py-1.5 !min-h-8 !rounded-lg')}
              >
                <Clock className="h-3.5 w-3.5" />
                Histórico
              </button>
            )}

            {(hasEditAction || hasEditPaymentAction || hasCancelAction) && (
              <div className="relative flex-shrink-0" ref={actionsMenuRef}>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setShowActionsMenu(!showActionsMenu); }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-japhub-gray-light text-japhub-gray-medium hover:bg-japhub-gray-medium/25 hover:text-japhub-gray-dark transition-colors"
                  aria-label="Mais ações"
                  aria-expanded={showActionsMenu}
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
                {showActionsMenu && (
                  <div
                    className="absolute right-0 bottom-full mb-1 z-10 w-48 rounded-xl border-0 bg-white shadow-lg p-1.5 animate-fade-in"
                    role="menu"
                  >
                    {hasEditAction && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onEdit(); setShowActionsMenu(false); }}
                        className={clsx(menuItemClass, 'text-info-600 hover:!bg-info-50')}
                        role="menuitem"
                      >
                        <Edit className="h-4 w-4" />
                        Editar solicitação
                      </button>
                    )}
                    {hasEditPaymentAction && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onEditPayment?.(); setShowActionsMenu(false); }}
                        className={clsx(menuItemClass, 'text-info-600 hover:!bg-info-50')}
                        role="menuitem"
                      >
                        <Edit className="h-4 w-4" />
                        Editar pagamento
                      </button>
                    )}
                    {hasCancelAction && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onCancel(); setShowActionsMenu(false); }}
                        className={clsx(menuItemClass, 'text-error-600 hover:!bg-error-50')}
                        role="menuitem"
                      >
                        <X className="h-4 w-4" />
                        Cancelar solicitação
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {!hidePrimaryAction && (
              <button
                onClick={(e) => { e.stopPropagation(); onPrimaryAction(); }}
                disabled={isPrimaryActionLoading}
                className={clsx(
                  DesignTokens.japhub.button.primary,
                  '!text-xs !px-3 !py-1.5 !min-h-8 !rounded-lg',
                  isPrimaryActionLoading && 'opacity-50 pointer-events-none',
                )}
                aria-label={primaryActionLabel}
              >
                {isPrimaryActionLoading ? (
                  <span className="inline-flex h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : null}
                {primaryActionLabel}
              </button>
            )}
          </>
        )}
      </div>
    </footer>
  );
}, (prevProps, nextProps) => {
  if (prevProps.isPrimaryActionLoading !== nextProps.isPrimaryActionLoading) {
    return false;
  }

  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.request.status === nextProps.request.status &&
    prevProps.hidePrimaryAction === nextProps.hidePrimaryAction &&
    prevProps.viewContext === nextProps.viewContext
  );
});

CardFooter.displayName = 'CardFooter';
