import { memo, useState, useEffect, useRef } from 'react';
import { PaymentRequest } from '../../services/types';
import { TableStatusBadge } from './TableStatusBadge';
import { TableTypeBadge } from './TableTypeBadge';
import { TableDueDatePill } from './TableDueDatePill';
import { formatCurrencyBRL } from '../../utils/transformers';
import { getDisplayStatus } from '../../utils/status';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { MoreVertical, Edit, X, FileText, ChevronRight, ChevronDown } from 'lucide-react';
import { Button } from '../ui/Button';
import toast from 'react-hot-toast';
import { tableChrome } from './tableChrome';

interface Column {
  id: string;
  label: string;
  sortable?: boolean;
  pinned?: boolean;
  visible: boolean;
}

interface TableRowProps {
  request: PaymentRequest;
  visibleColumns: Column[];
  isSelected: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  rowIndex: number;
  onSelect: (checked: boolean) => void;
  onClick: () => void;
  onEdit: () => void;
  onCancel: () => void;
}

const renderTableCell = (column: Column, request: PaymentRequest, onCopyId?: () => void) => {
  switch (column.id) {
    case 'id':
      return (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onCopyId?.();
          }}
          className={clsx(
            DesignTokens.typography.bodySmall,
            'font-sans tabular-nums text-japhub-gray-medium hover:text-japhub-gray-dark hover:underline transition-colors cursor-pointer'
          )}
          title="Clique para copiar ID completo"
        >
          {request.id.slice(-8).toUpperCase()}
        </button>
      );
    case 'requester':
      return (
        <div className="flex items-center gap-1.5">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-japhub-gray-dark text-sm font-semibold text-white">
            {request.requester?.name?.charAt(0).toUpperCase() || '?'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-japhub-gray-dark truncate')}>
              {request.requester?.name || 'N/A'}
            </span>
            {request.requester?.email && (
              <span className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium truncate')}>
                {request.requester.email}
              </span>
            )}
          </div>
        </div>
      );
    case 'createdAt':
      return (
        <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-japhub-gray-dark tabular-nums')}>
          {format(new Date(request.createdAt), "dd/MM/yyyy", { locale: ptBR })}
        </span>
      );
    case 'type':
      return <TableTypeBadge type={request.requestType} />;
    case 'status':
      return <TableStatusBadge status={getDisplayStatus(request)} />;
    case 'amount':
      return (
        <span className={clsx(DesignTokens.typography.bodySmall, 'text-right font-semibold tabular-nums text-japhub-gray-dark')}>
          {formatCurrencyBRL(request.grossAmount)}
        </span>
      );
    case 'dueDate':
      return <TableDueDatePill date={request.dueDate} status={request.status} installments={request.installments} paymentMethod={request.paymentMethod} />;
    case 'supplier':
      return (
        <div className="flex flex-col min-w-0">
          <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-japhub-gray-dark truncate')}>
            {request.supplierName || request.physicalPersonName || 'N/A'}
          </span>
          {request.supplierCnpj && (
            <span className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium truncate')}>
              {request.supplierCnpj}
            </span>
          )}
          {!request.supplierCnpj && request.cpf && (
            <span className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium truncate')}>
              {request.cpf}
            </span>
          )}
        </div>
      );
    case 'costCenter':
      return (
        <div className="flex flex-col min-w-0">
          <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-japhub-gray-dark truncate')}>
            {request.costCenter}
          </span>
          {request.department?.name && (
            <span className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium truncate')}>
              {request.department.name}
            </span>
          )}
        </div>
      );
    case 'attachments':
      const count = request.attachments?.length || 0;
      return (
        <span className="inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-japhub-gray-medium/25 px-1.5 py-0.5 text-sm font-semibold tabular-nums text-japhub-gray-dark">
          {count}
        </span>
      );
    default:
      return null;
  }
};

export const TableRow = memo(({
  request,
  visibleColumns,
  isSelected,
  isExpanded,
  onToggleExpand,
  rowIndex,
  onSelect,
  onClick,
  onEdit,
  onCancel,
}: TableRowProps) => {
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

  // Verificar quais ações estão disponíveis
  const hasEditAction = request.status !== 'CANCELED' && 
                        request.status !== 'PAID' && 
                        request.status !== 'CLOSED' &&
                        !(request.complianceReviews?.[0]?.status === 'APPROVED');
  const hasCancelAction = request.status !== 'CANCELED' && 
                          request.status !== 'PAID' && 
                          request.status !== 'CLOSED';

  const stripeClass = rowIndex % 2 === 0 ? 'bg-white' : 'bg-japhub-gray-light';

  return (
    <tr
      className={clsx(
        'transition-colors duration-150',
        stripeClass,
        isSelected && 'border-l-4 border-l-japhub-gray-dark bg-info-100',
        !isSelected && 'hover:bg-japhub-gray-light/90'
      )}
      onDoubleClick={onClick}
      title="Duplo clique para ver detalhes"
    >
      <td className={clsx(tableChrome.bodyCell)} onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onSelect(e.target.checked)}
          onClick={(e) => e.stopPropagation()}
          className="h-3.5 w-3.5 rounded border-japhub-gray-medium text-japhub-gray-dark focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/25 focus-visible:ring-offset-1"
        />
      </td>
      <td className={clsx(tableChrome.bodyCell, 'px-1')}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand();
          }}
          className={clsx(
            'inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-japhub-gray-medium/30 bg-white text-japhub-gray-medium transition-colors',
            'hover:border-japhub-gray-medium/50 hover:bg-japhub-gray-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1',
            isExpanded && 'border-japhub-gray-medium/45 bg-japhub-gray-light shadow-inner'
          )}
          title={isExpanded ? 'Recolher' : 'Ampliar linha'}
          aria-expanded={isExpanded}
        >
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
          ) : (
            <ChevronRight className="h-4 w-4 text-japhub-gray-medium" strokeWidth={2} />
          )}
        </button>
      </td>
      {visibleColumns.map((column) => (
        <td
          key={column.id}
          className={clsx(
            tableChrome.bodyCell,
            'overflow-hidden',
            column.id === 'amount' ? 'text-right' : 'text-left'
          )}
        >
          {renderTableCell(column, request, () => {
            navigator.clipboard.writeText(request.id);
            toast.success('ID copiado para a área de transferência');
          })}
        </td>
      ))}
      <td
        className={clsx(tableChrome.bodyCell, tableChrome.bodyCellLast, 'text-right')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative" ref={actionsMenuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowActionsMenu(!showActionsMenu);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-japhub-gray-medium transition-colors hover:bg-japhub-gray-medium/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
            title="Ações"
            aria-expanded={showActionsMenu}
            aria-haspopup="true"
          >
            <MoreVertical className="h-3.5 w-3.5 text-japhub-gray-medium" />
          </button>

          {showActionsMenu && (
            <div className="absolute right-0 top-full z-[120] mt-1 w-48 rounded-xl border border-japhub-gray-medium/40 bg-white py-1 shadow-card-hover">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClick();
                  setShowActionsMenu(false);
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-japhub-gray-medium hover:bg-japhub-gray-light"
              >
                <FileText className="h-3.5 w-3.5" />
                Ver detalhes
              </button>
              {hasEditAction && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit();
                    setShowActionsMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-info-600 hover:bg-info-50 flex items-center gap-2"
                >
                  <Edit className="h-3.5 w-3.5" />
                  Editar
                </button>
              )}
              {hasCancelAction && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCancel();
                    setShowActionsMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-error-600 hover:bg-error-50 flex items-center gap-2"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancelar
                </button>
              )}
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.isExpanded === nextProps.isExpanded &&
    prevProps.rowIndex === nextProps.rowIndex &&
    prevProps.request.status === nextProps.request.status &&
    prevProps.request.updatedAt === nextProps.request.updatedAt
  );
});

TableRow.displayName = 'TableRow';





