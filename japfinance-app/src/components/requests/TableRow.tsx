import { memo, useState, useEffect, useRef } from 'react';
import { PaymentRequest } from '../../services/types';
import { TableStatusBadge } from './TableStatusBadge';
import { TableTypeBadge } from './TableTypeBadge';
import { TableDueDatePill } from './TableDueDatePill';
import { formatCurrencyBRL } from '../../utils/transformers';
import { getDisplayStatus } from '../../utils/status';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MoreVertical, Eye, Edit, X, FileText } from 'lucide-react';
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
          className="font-mono text-[10px] text-japhub-gray-medium hover:text-info-600 hover:underline transition-colors cursor-pointer"
          title="Clique para copiar ID completo"
        >
          {request.id.slice(-8).toUpperCase()}
        </button>
      );
    case 'requester':
      return (
        <div className="flex items-center gap-1.5">
          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-japhub-gray-dark text-[10px] font-semibold text-white">
            {request.requester?.name?.charAt(0).toUpperCase() || '?'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-medium text-japhub-text truncate">
              {request.requester?.name || 'N/A'}
            </span>
            {request.requester?.email && (
              <span className="text-[10px] text-japhub-gray-medium truncate">{request.requester.email}</span>
            )}
          </div>
        </div>
      );
    case 'createdAt':
      return (
        <span className="text-xs text-japhub-text">
          {format(new Date(request.createdAt), "dd/MM/yyyy", { locale: ptBR })}
        </span>
      );
    case 'type':
      return <TableTypeBadge type={request.requestType} />;
    case 'status':
      return <TableStatusBadge status={getDisplayStatus(request)} />;
    case 'amount':
      return (
        <span className="text-right text-xs font-semibold text-japhub-text">
          {formatCurrencyBRL(request.grossAmount)}
        </span>
      );
    case 'dueDate':
      return <TableDueDatePill date={request.dueDate} status={request.status} installments={request.installments} paymentMethod={request.paymentMethod} />;
    case 'supplier':
      return (
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-medium text-japhub-text truncate">
            {request.supplierName || 'N/A'}
          </span>
          {request.supplierCnpj && (
            <span className="text-[10px] text-japhub-gray-medium truncate">{request.supplierCnpj}</span>
          )}
        </div>
      );
    case 'costCenter':
      return (
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-medium text-japhub-text truncate">{request.costCenter}</span>
          {request.department?.name && (
            <span className="text-[10px] text-japhub-gray-medium truncate">{request.department.name}</span>
          )}
        </div>
      );
    case 'attachments':
      const count = request.attachments?.length || 0;
      return (
        <span className="inline-flex items-center rounded-full bg-japhub-gray-light px-1.5 py-0.5 text-[10px] font-semibold text-japhub-text">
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

  return (
    <tr
      className={`transition-colors duration-150 ${
        isSelected
          ? 'bg-info-50 border-l-2 border-l-info-500'
          : 'hover:bg-neutral-50'
      }`}
      onDoubleClick={onClick}
      title="Duplo clique para ver detalhes"
    >
      <td className="px-2 py-1 border-r border-neutral-200" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onSelect(e.target.checked)}
          onClick={(e) => e.stopPropagation()}
          className="h-3.5 w-3.5 rounded border-neutral-300 text-info-600 focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
        />
      </td>
      {visibleColumns.map((column, index, array) => (
        <td
          key={column.id}
          className={`px-2 py-1 text-xs border-r border-neutral-200 overflow-hidden ${
            column.id === 'amount' ? 'text-right' : ''
          } ${index === array.length - 1 ? 'border-r-0' : ''}`}
        >
          {renderTableCell(column, request, () => {
            navigator.clipboard.writeText(request.id);
            toast.success('ID copiado para a área de transferência');
          })}
        </td>
      ))}
      <td className="px-2 py-1 text-right border-r-0" onClick={(e) => e.stopPropagation()}>
        <div className="relative" ref={actionsMenuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowActionsMenu(!showActionsMenu);
            }}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-neutral-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
            title="Ações"
            aria-expanded={showActionsMenu}
            aria-haspopup="true"
          >
            <MoreVertical className="h-3.5 w-3.5 text-japhub-gray-medium" />
          </button>

          {showActionsMenu && (
            <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-lg border border-neutral-200 bg-white shadow-lg py-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClick();
                  setShowActionsMenu(false);
                }}
                className="w-full px-4 py-2 text-left text-xs text-japhub-gray-medium hover:bg-neutral-50 flex items-center gap-2"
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
    prevProps.request.status === nextProps.request.status &&
    prevProps.request.updatedAt === nextProps.request.updatedAt
  );
});

TableRow.displayName = 'TableRow';





