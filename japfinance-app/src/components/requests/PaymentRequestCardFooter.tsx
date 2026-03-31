import { PaymentRequest } from '../../services/types';
import { FileText, Download, X, Edit, MoreVertical, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '../ui/Button';
import { PaymentRequestCardProgress } from './PaymentRequestCardProgress';
import { filesApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';
import { useState, useRef, useEffect, useMemo } from 'react';

interface PaymentRequestCardFooterProps {
  request: PaymentRequest;
  onOpenDetails: () => void;
  onViewHistory?: () => void;
  onCancel: () => void;
  onEdit: () => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
  hidePrimaryAction?: boolean;
}

export const PaymentRequestCardFooter = ({
  request,
  onOpenDetails,
  onViewHistory,
  onCancel,
  onEdit,
  onPrimaryAction,
  primaryActionLabel,
  hidePrimaryAction = false,
}: PaymentRequestCardFooterProps) => {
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

  const formattedCreatedAt = useMemo(
    () => new Date(request.createdAt).toLocaleDateString('pt-BR'),
    [request.createdAt]
  );

  const hasEditAction = request.status !== 'CANCELED' && 
                        request.status !== 'PAID' && 
                        request.status !== 'CLOSED' &&
                        !(request.complianceReviews?.[0]?.status === 'APPROVED');
  const hasCancelAction = request.status !== 'CANCELED' && 
                          request.status !== 'PAID' && 
                          request.status !== 'CLOSED';
  // Sempre mostrar botão de histórico se o callback estiver disponível
  // O histórico será buscado quando o modal abrir
  const hasHistory = !!onViewHistory;
  const secondaryActionsCount = (hasEditAction ? 1 : 0) + (hasCancelAction ? 1 : 0) + 1 + (hasHistory ? 1 : 0);

  const handleDownloadAttachment = async (attachmentId: string, originalName: string) => {
    try {
      const blob = await filesApi.downloadFile(attachmentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast.error('Erro ao baixar arquivo');
    }
  };

  return (
    <footer className="flex flex-col gap-2 border-t border-japhub-gray-light pt-2.5">
      {/* Progresso do fluxo - colapsável */}
      <button
        onClick={() => setShowProgress(!showProgress)}
        className="flex items-center justify-between w-full text-left text-xs text-japhub-gray-medium hover:text-japhub-text transition-colors py-1"
        type="button"
      >
        <span>Progresso do fluxo</span>
        {showProgress ? (
          <ChevronUp className="h-3 w-3" />
        ) : (
          <ChevronDown className="h-3 w-3" />
        )}
      </button>
      {showProgress && (
        <div className="pb-2">
          <PaymentRequestCardProgress request={request} />
        </div>
      )}

      {/* Anexos, Data e Ações - Compacto */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-japhub-gray-medium">
          <span>{formattedCreatedAt}</span>
          {request.attachments && request.attachments.length > 0 && (
            <span className="text-info-700">
              • {request.attachments.length} anexo{request.attachments.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        {/* Ações Secundárias - Agrupadas */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {secondaryActionsCount > 2 ? (
            <div className="relative flex-shrink-0" ref={actionsMenuRef}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="gap-1 flex-shrink-0 px-2"
                aria-label="Mais ações"
                aria-expanded={showActionsMenu}
              >
                <MoreVertical className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Mais</span>
              </Button>
              {showActionsMenu && (
                <div 
                  className="absolute right-0 bottom-full mb-2 z-10 w-48 rounded-lg border border-japhub-gray-light bg-white shadow-lg py-1 animate-fade-in"
                  role="menu"
                >
                  <button
                    onClick={() => {
                      onOpenDetails();
                      setShowActionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-japhub-gray-medium hover:bg-japhub-gray-light flex items-center gap-2"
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
                      className="w-full px-4 py-2 text-left text-sm text-japhub-gray-medium hover:bg-japhub-gray-light flex items-center gap-2"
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
              <Button variant="ghost" size="sm" onClick={onOpenDetails} className="px-2" aria-label="Ver detalhes">
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline ml-1">Detalhes</span>
              </Button>
              {onViewHistory && (
                <Button variant="ghost" size="sm" onClick={onViewHistory} className="px-2" aria-label="Ver histórico">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline ml-1">Histórico</span>
                </Button>
              )}
              {hasEditAction && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onEdit}
                  className="text-info-600 border-info-200 hover:bg-info-50 px-2"
                  aria-label="Editar solicitação"
                >
                  <Edit className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline ml-1">Editar</span>
                </Button>
              )}
              {hasCancelAction && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onCancel}
                  className="text-error-600 border-error-200 hover:bg-error-50 px-2"
                  aria-label="Cancelar solicitação"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline ml-1">Cancelar</span>
                </Button>
              )}
            </>
          )}
        </div>
        {/* Ação Primária - Destacada */}
        {!hidePrimaryAction && (
          <Button 
            size="sm" 
            onClick={onPrimaryAction} 
            className="min-w-[100px] sm:min-w-[120px] justify-center"
            aria-label={primaryActionLabel}
          >
            {primaryActionLabel}
          </Button>
        )}
      </div>
    </footer>
  );
};











