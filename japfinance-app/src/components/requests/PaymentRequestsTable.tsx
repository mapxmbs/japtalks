import { PaymentRequest } from '../../services/types';
import { TableRow } from './TableRow';
import { TableHeaderCell } from './TableHeaderCell';
import { TableSkeleton } from './TableSkeleton';
import { TableEmptyState } from './TableEmptyState';
import { TablePagination } from './TablePagination';

interface Column {
  id: string;
  label: string;
  sortable?: boolean;
  pinned?: boolean;
  visible: boolean;
}

interface PaymentRequestsTableProps {
  requests: PaymentRequest[];
  isLoading: boolean;
  visibleColumns: Column[];
  selectedIds: Set<string>;
  sortBy?: string;
  sortOrder: 'asc' | 'desc';
  onRowClick: (request: PaymentRequest) => void;
  onSelectAll: (checked: boolean) => void;
  onSelectRow: (id: string, checked: boolean) => void;
  onSort: (column: string) => void;
  onEdit: (request: PaymentRequest) => void;
  onCancel: (request: PaymentRequest) => void;
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

export const PaymentRequestsTable = ({
  requests,
  isLoading,
  visibleColumns,
  selectedIds,
  sortBy,
  sortOrder,
  onRowClick,
  onSelectAll,
  onSelectRow,
  onSort,
  onEdit,
  onCancel,
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
}: PaymentRequestsTableProps) => {
  const allSelected = requests.length > 0 && requests.every((r) => selectedIds.has(r.id));
  const someSelected = requests.some((r) => selectedIds.has(r.id));

  if (isLoading && requests.length === 0) {
    return <TableSkeleton />;
  }

  if (requests.length === 0) {
    return <TableEmptyState />;
  }

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-japhub-gray-light">
            <tr>
              <th className="w-12 px-4 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(input) => {
                    if (input) input.indeterminate = someSelected && !allSelected;
                  }}
                  onChange={(e) => onSelectAll(e.target.checked)}
                  className="h-4 w-4 rounded border-neutral-300 text-info-600 focus:ring-info-500"
                />
              </th>
              {visibleColumns.map((column) => (
                <TableHeaderCell
                  key={column.id}
                  column={column}
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                />
              ))}
              <th className="w-20 px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {requests.map((request) => (
              <TableRow
                key={request.id}
                request={request}
                visibleColumns={visibleColumns}
                isSelected={selectedIds.has(request.id)}
                onSelect={(checked) => onSelectRow(request.id, checked)}
                onClick={() => onRowClick(request)}
                onEdit={() => onEdit(request)}
                onCancel={() => onCancel(request)}
              />
            ))}
          </tbody>
        </table>
      </div>

      <TablePagination
        page={page}
        limit={limit}
        total={total}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </div>
  );
};





