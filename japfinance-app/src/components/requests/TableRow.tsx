import { memo } from 'react';
import { PaymentRequest } from '../../services/types';
import { StatusBadge } from '../ui/StatusBadge';
import { TypeBadge } from '../ui/TypeBadge';
import { DueDatePill } from '../ui/DueDatePill';
import { formatCurrencyBRL } from '../../utils/transformers';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MoreVertical, Eye, Edit, X } from 'lucide-react';
import { Button } from '../ui/Button';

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

const renderTableCell = (column: Column, request: PaymentRequest) => {
  switch (column.id) {
    case 'id':
      return (
        <span className="font-mono text-xs text-japhub-gray-medium">
          {request.id.slice(-8).toUpperCase()}
        </span>
      );
    case 'requester':
      return (
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-japhub-gray-dark text-xs font-semibold text-white">
            {request.requester?.name?.charAt(0).toUpperCase() || '?'}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-japhub-gray-dark">
              {request.requester?.name || 'N/A'}
            </span>
            {request.requester?.email && (
              <span className="text-xs text-japhub-gray-medium">{request.requester.email}</span>
            )}
          </div>
        </div>
      );
    case 'createdAt':
      return (
        <span className="text-sm text-japhub-gray-dark">
          {format(new Date(request.createdAt), "dd 'de' MMM 'de' yyyy", { locale: ptBR })}
        </span>
      );
    case 'type':
      return <TypeBadge type={request.requestType} />;
    case 'status':
      return <StatusBadge value={request.status} />;
    case 'amount':
      return (
        <span className="text-right font-semibold text-japhub-gray-dark">
          {formatCurrencyBRL(request.grossAmount)}
        </span>
      );
    case 'dueDate':
      return <DueDatePill date={request.dueDate} />;
    case 'supplier':
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium text-japhub-gray-dark">
            {request.supplierName || 'N/A'}
          </span>
          {request.supplierCnpj && (
            <span className="text-xs text-japhub-gray-medium">{request.supplierCnpj}</span>
          )}
        </div>
      );
    case 'costCenter':
      return (
        <div className="flex flex-col">
          <span className="text-sm font-medium text-japhub-gray-dark">{request.costCenter}</span>
          {request.department?.name && (
            <span className="text-xs text-japhub-gray-medium">{request.department.name}</span>
          )}
        </div>
      );
    case 'attachments':
      const count = request.attachments?.length || 0;
      return (
        <span className="inline-flex items-center rounded-full bg-japhub-gray-light px-2 py-1 text-xs font-semibold text-japhub-gray-dark">
          {count} {count === 1 ? 'anexo' : 'anexos'}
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
  return (
    <tr
      className={`cursor-pointer transition-colors duration-150 ${
        isSelected
          ? 'bg-info-50 border-l-4 border-l-info-500'
          : 'hover:bg-japhub-gray-light/50'
      }`}
      onClick={onClick}
    >
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onSelect(e.target.checked)}
          onClick={(e) => e.stopPropagation()}
          className="h-4 w-4 rounded border-neutral-300 text-info-600 focus:ring-info-500"
        />
      </td>
      {visibleColumns.map((column) => (
        <td
          key={column.id}
          className={`px-4 py-3 text-sm ${
            column.id === 'amount' ? 'text-right' : ''
          }`}
        >
          {renderTableCell(column, request)}
        </td>
      ))}
      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              // TODO: Abrir menu de ações
            }}
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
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





