import { useState, useRef, useEffect, memo, useCallback } from 'react';
import { MoreVertical, Eye, Edit, X, ChevronDown, ChevronUp } from 'lucide-react';
import { PaymentRequest } from '../../services/types';
import { formatCurrencyBRL, getDueDateLabel } from '../../utils/transformers';
import { getDisplayStatus } from '../../utils/status';
import { TableStatusBadge } from './TableStatusBadge';
import { TableTypeBadge } from './TableTypeBadge';
import { Tooltip } from '../ui/Tooltip';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

interface MobileTableRowProps {
  request: PaymentRequest;
  onRowClick: (request: PaymentRequest) => void;
  onEdit: (request: PaymentRequest) => void;
  onCancel: (request: PaymentRequest) => void;
  isSelected?: boolean;
  onSelect?: (checked: boolean) => void;
}

const MobileTableRowComponent = ({
  request,
  onRowClick,
  onEdit,
  onCancel,
  isSelected = false,
  onSelect,
}: MobileTableRowProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });

  const shortId = request.id.slice(-8).toUpperCase();

  const formatDate = (date: string) => {
    const d = new Date(date);
    const today = new Date();
    const diffTime = today.getTime() - d.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Hoje';
    if (diffDays === 1) return 'Ontem';
    if (diffDays < 7) return `Há ${diffDays} dias`;
    return d.toLocaleDateString('pt-BR');
  };

  useEffect(() => {
    if (showActionsMenu && menuButtonRef.current) {
      const rect = menuButtonRef.current.getBoundingClientRect();
      setMenuPosition({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right,
      });
    }
  }, [showActionsMenu]);

  return (
    <div
      className={`rounded-lg border transition-all ${
        isSelected ? 'border-info-500 bg-info-50' : 'border-japhub-gray-light bg-white'
      }`}
    >
      {/* Header compacto */}
      <div className="flex items-center gap-3 p-4">
        {onSelect && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onSelect(e.target.checked)}
            className="rounded border-japhub-gray-medium text-info-600 focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1 h-5 w-5"
            onClick={(e) => e.stopPropagation()}
            aria-label={`Selecionar solicitação ${shortId}`}
            aria-checked={isSelected}
          />
        )}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-sans tabular-nums text-sm font-semibold text-japhub-text">#{shortId}</span>
            <TableStatusBadge status={getDisplayStatus(request)} />
          </div>
          <div className="text-xl font-semibold text-japhub-text">
            {formatCurrencyBRL(request.amount ?? request.grossAmount)}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Tooltip content="Ver detalhes" position="top">
            <button
              type="button"
              onClick={() => onRowClick(request)}
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-japhub-gray-light transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
              aria-label="Ver detalhes da solicitação"
            >
              <Eye className="h-5 w-5 text-japhub-gray-medium" />
            </button>
          </Tooltip>
          
          <div className="relative">
            <Tooltip content="Mais opções" position="top">
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-japhub-gray-light transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                aria-label="Mais ações"
                aria-expanded={showActionsMenu}
                aria-haspopup="true"
              >
                <MoreVertical className="h-5 w-5 text-japhub-gray-medium" />
              </button>
            </Tooltip>
            {showActionsMenu && (
              <>
                <div
                  className={clsx('fixed inset-0', DesignTokens.layer.sidebarBackdrop)}
                  onClick={() => setShowActionsMenu(false)}
                  aria-hidden
                />
                <div
                  className={clsx(
                    'fixed w-48 rounded-lg border border-japhub-gray-light bg-white shadow-xl',
                    DesignTokens.layer.dropdown,
                  )}
                  style={{
                    top: `${menuPosition.top}px`,
                    right: `${menuPosition.right}px`,
                  }}
                  role="menu"
                  aria-label="Menu de ações"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onRowClick(request);
                      setShowActionsMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-japhub-text hover:bg-japhub-gray-light transition-colors first:rounded-t-lg touch-manipulation focus:outline-none focus:bg-japhub-gray-light"
                    role="menuitem"
                  >
                    <Eye className="h-4 w-4" />
                    Ver detalhes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onEdit(request);
                      setShowActionsMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-japhub-text hover:bg-japhub-gray-light transition-colors touch-manipulation focus:outline-none focus:bg-japhub-gray-light"
                    role="menuitem"
                  >
                    <Edit className="h-4 w-4" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCancel(request);
                      setShowActionsMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-error-700 hover:bg-error-50 transition-colors last:rounded-b-lg touch-manipulation focus:outline-none focus:bg-error-50"
                    role="menuitem"
                  >
                    <X className="h-4 w-4" />
                    Cancelar
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-japhub-gray-light transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
            aria-label={isExpanded ? 'Recolher detalhes' : 'Expandir detalhes'}
            aria-expanded={isExpanded}
          >
            {isExpanded ? (
              <ChevronUp className="h-5 w-5 text-japhub-gray-medium" />
            ) : (
              <ChevronDown className="h-5 w-5 text-japhub-gray-medium" />
            )}
          </button>
        </div>
      </div>

      {/* Detalhes expandidos */}
      {isExpanded && (
        <div className="border-t border-japhub-gray-light p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-sm text-japhub-gray-medium mb-1">Solicitante</div>
              <div className="text-sm font-medium text-japhub-text">
                {request.requester?.name || 'N/A'}
              </div>
            </div>
            <div>
              <div className="text-sm text-japhub-gray-medium mb-1">Data</div>
              <div className="text-sm text-japhub-text">{formatDate(request.createdAt)}</div>
            </div>
            <div>
              <div className="text-sm text-japhub-gray-medium mb-1">{getDueDateLabel(request.paymentMethod || null)}</div>
              <div className="text-sm text-japhub-text">
                {new Date(request.dueDate).toLocaleDateString('pt-BR')}
              </div>
            </div>
            {(request.supplierName || request.physicalPersonName) && (
              <div>
                <div className="text-sm text-japhub-gray-medium mb-1">
                  {request.physicalPersonName && !request.supplierName ? 'Pessoa Física' : 'Fornecedor'}
                </div>
                <div className="text-sm text-japhub-text truncate">{request.supplierName || request.physicalPersonName}</div>
              </div>
            )}
            {request.costCenter && (
              <div>
                <div className="text-sm text-japhub-gray-medium mb-1">Centro de Custo</div>
                <div className="text-sm text-japhub-text truncate">{request.costCenter}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Memoizar para evitar re-renders desnecessários
export const MobileTableRow = memo(MobileTableRowComponent, (prevProps, nextProps) => {
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.isSelected === nextProps.isSelected
  );
});

