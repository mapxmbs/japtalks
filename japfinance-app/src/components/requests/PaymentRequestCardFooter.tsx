import { PaymentRequest } from '../../services/types';
import { FileText, Download, X, Edit, MoreVertical } from 'lucide-react';
import { Button } from '../ui/Button';
import { PaymentRequestCardProgress } from './PaymentRequestCardProgress';
import { filesApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';
import { useState, useRef, useEffect, useMemo } from 'react';

interface PaymentRequestCardFooterProps {
  request: PaymentRequest;
  onOpenDetails: () => void;
  onCancel: () => void;
  onEdit: () => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
  hidePrimaryAction?: boolean;
}

export const PaymentRequestCardFooter = ({
  request,
  onOpenDetails,
  onCancel,
  onEdit,
  onPrimaryAction,
  primaryActionLabel,
  hidePrimaryAction = false,
}: PaymentRequestCardFooterProps) => {
  const [showActionsMenu, setShowActionsMenu] = useState(false);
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
  const secondaryActionsCount = (hasEditAction ? 1 : 0) + (hasCancelAction ? 1 : 0) + 1;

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
    <footer className="flex flex-col gap-3 border-t border-neutral-100 pt-4">
      {/* Indicador de Etapas do Fluxo */}
      <PaymentRequestCardProgress request={request} />

      {/* Anexos e Data */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-japhub-gray-medium">
          <span>Solicitado em {formattedCreatedAt}</span>
          {request.attachments && request.attachments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {request.attachments.slice(0, 3).map((attachment) => (
                <button
                  key={attachment.id}
                  onClick={() => handleDownloadAttachment(attachment.id, attachment.originalName)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-info-200 bg-info-50 px-2.5 py-1.5 text-xs font-medium text-info-700 transition-all hover:bg-info-100 hover:border-info-300 hover:shadow-md active:scale-95 min-h-[32px] md:px-3 md:py-2 md:min-h-[36px]"
                  title={`Baixar: ${attachment.originalName}`}
                  aria-label={`Baixar anexo ${attachment.originalName}`}
                >
                  <FileText className="h-3.5 w-3.5 flex-shrink-0 md:h-4 md:w-4" aria-hidden="true" />
                  <span className="max-w-[90px] truncate md:max-w-[110px]">{attachment.originalName}</span>
                  <Download className="h-3.5 w-3.5 flex-shrink-0 md:h-4 md:w-4" aria-hidden="true" />
                </button>
              ))}
              {request.attachments.length > 3 && (
                <span className="text-xs text-japhub-gray-medium">
                  +{request.attachments.length - 3} mais
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Ações - Hierarquia Clara */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Ações Secundárias - Agrupadas */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {secondaryActionsCount > 2 ? (
            <div className="relative flex-shrink-0" ref={actionsMenuRef}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="gap-1.5 flex-shrink-0"
                aria-label="Mais ações"
                aria-expanded={showActionsMenu}
              >
                <MoreVertical className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <span>Mais ações</span>
              </Button>
              {showActionsMenu && (
                <div 
                  className="absolute left-0 bottom-full mb-2 z-10 w-48 rounded-lg border border-neutral-200 bg-white shadow-lg py-1 animate-fade-in"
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
                    Detalhar fluxo
                  </button>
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
              <Button variant="ghost" size="sm" onClick={onOpenDetails} aria-label="Detalhar fluxo">
                Detalhar fluxo
              </Button>
              {hasEditAction && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onEdit}
                  className="text-info-600 border-info-200 hover:bg-info-50"
                  aria-label="Editar solicitação"
                >
                  <Edit className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
                  Editar
                </Button>
              )}
              {hasCancelAction && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onCancel}
                  className="text-error-600 border-error-200 hover:bg-error-50"
                  aria-label="Cancelar solicitação"
                >
                  <X className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
                  Cancelar
                </Button>
              )}
            </>
          )}
        </div>
        {/* Ação Primária - Destacada */}
        {!hidePrimaryAction && (
          <Button 
            size="md" 
            onClick={onPrimaryAction} 
            className="font-semibold shadow-md hover:shadow-lg min-w-[140px] justify-center"
            aria-label={primaryActionLabel}
          >
            {primaryActionLabel}
          </Button>
        )}
      </div>
    </footer>
  );
};











