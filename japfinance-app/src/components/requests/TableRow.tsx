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
            'font-sans tabular-nums text-zinc-600 hover:text-zinc-900 hover:underline transition-colors cursor-pointer'
          )}
          title="Clique para copiar ID completo"
        >
          {request.id.slice(-8).toUpperCase()}
        </button>
      );
    case 'requester':
      return (
        <div className="flex items-center gap-1.5">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-japhub-gray-dark text-xs font-semibold text-white">
            {request.requester?.name?.charAt(0).toUpperCase() || '?'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-zinc-900 truncate')}>
              {request.requester?.name || 'N/A'}
            </span>
            {request.requester?.email && (
              <span className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500 truncate')}>
                {request.requester.email}
              </span>
            )}
          </div>
        </div>
      );
    case 'createdAt':
      return (
        <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-zinc-800 tabular-nums')}>
          {format(new Date(request.createdAt), "dd/MM/yyyy", { locale: ptBR })}
        </span>
      );
    case 'type':
      return <TableTypeBadge type={request.requestType} />;
    case 'status':
      return <TableStatusBadge status={getDisplayStatus(request)} />;
    case 'amount':
      return (
        <span className={clsx(DesignTokens.typography.bodySmall, 'text-right font-semibold tabular-nums text-zinc-900')}>
          {formatCurrencyBRL(request.grossAmount)}
        </span>
      );
    case 'dueDate':
      return <TableDueDatePill date={request.dueDate} status={request.status} installments={request.installments} paymentMethod={request.paymentMethod} />;
    case 'supplier':
      return (
        <div className="flex flex-col min-w-0">
          <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-zinc-900 truncate')}>
            {request.supplierName || 'N/A'}
          </span>
          {request.supplierCnpj && (
            <span className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500 truncate')}>
              {request.supplierCnpj}
            </span>
          )}
        </div>
      );
    case 'costCenter':
      return (
        <div className="flex flex-col min-w-0">
          <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-zinc-900 truncate')}>
            {request.costCenter}
          </span>
          {request.department?.name && (
            <span className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500 truncate')}>
              {request.department.name}
            </span>
          )}
        </div>
      );
    case 'attachments':
      const count = request.attachments?.length || 0;
      return (
        <span className="inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-zinc-800">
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

  const stripeClass = rowIndex % 2 === 0 ? 'bg-white' : 'bg-zinc-50/70';

  return (
    <tr
      className={clsx(
        'transition-colors duration-150 border-b border-zinc-100',
        stripeClass,
        isSelected && 'border-l-2 border-l-zinc-900 bg-sky-50/80',
        !isSelected && 'hover:bg-zinc-100/80'
      )}
      onDoubleClick={onClick}
      title="Duplo clique para ver detalhes"
    >
      <td className="border-r border-zinc-100/90 px-2 py-2" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onSelect(e.target.checked)}
          onClick={(e) => e.stopPropagation()}
          className="h-3.5 w-3.5 rounded border-zinc-400 text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/25 focus-visible:ring-offset-1"
        />
      </td>
      <td className="border-r border-zinc-100/90 px-1 py-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand();
          }}
          className={clsx(
            DesignTokens.projectTab.iconBtn,
            'h-8 w-8 rounded-lg',
            isExpanded && 'bg-zinc-200/90 shadow-inner'
          )}
          title={isExpanded ? 'Recolher' : 'Ampliar linha'}
          aria-expanded={isExpanded}
        >
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-zinc-800" strokeWidth={2} />
          ) : (
            <ChevronRight className="h-4 w-4 text-zinc-600" strokeWidth={2} />
          )}
        </button>
      </td>
      {visibleColumns.map((column, index, array) => (
        <td
          key={column.id}
          className={clsx(
            'border-r border-zinc-100/90 px-2 py-2 overflow-hidden',
            column.id === 'amount' ? 'text-right' : '',
            index === array.length - 1 ? 'border-r-0' : ''
          )}
        >
          {renderTableCell(column, request, () => {
            navigator.clipboard.writeText(request.id);
            toast.success('ID copiado para a área de transferência');
          })}
        </td>
      ))}
      <td className="border-r-0 px-2 py-2 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="relative" ref={actionsMenuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowActionsMenu(!showActionsMenu);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
            title="Ações"
            aria-expanded={showActionsMenu}
            aria-haspopup="true"
          >
            <MoreVertical className="h-3.5 w-3.5 text-japhub-gray-medium" />
          </button>

          {showActionsMenu && (
            <div className="absolute right-0 top-full z-[120] mt-1 w-48 rounded-xl border border-zinc-200 bg-white py-1 shadow-card-hover">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClick();
                  setShowActionsMenu(false);
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs text-japhub-gray-medium hover:bg-zinc-50"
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
                  className="w-full px-4 py-2 text-left text-xs text-info-600 hover:bg-info-50 flex items-center gap-2"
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
                  className="w-full px-4 py-2 text-left text-xs text-error-600 hover:bg-error-50 flex items-center gap-2"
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





