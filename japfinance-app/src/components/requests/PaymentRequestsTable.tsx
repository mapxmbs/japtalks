import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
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

const COLUMN_WIDTHS: Record<string, string> = {
  id: '80px',
  requester: '160px',
  createdAt: '115px',
  type: '200px',
  status: '185px',
  amount: '110px',
  dueDate: '115px',
  supplier: '220px',
  costCenter: '120px',
  attachments: '65px',
};

const TableColGroup = ({ visibleColumns }: { visibleColumns: Column[] }) => (
  <colgroup>
    <col style={{ width: '40px' }} />
    {visibleColumns.map((col) => (
      <col key={col.id} style={{ width: COLUMN_WIDTHS[col.id] || '120px' }} />
    ))}
    <col style={{ width: '56px' }} />
  </colgroup>
);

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
  
  // Refs para virtualização
  const parentRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  
  // Virtualização apenas se houver mais de 20 itens (melhora performance)
  const shouldVirtualize = requests.length > 20;
  
  // Configurar virtualizador de linhas
  const rowVirtualizer = useVirtualizer({
    count: requests.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 60, // Altura estimada da linha (ajustar conforme necessário)
    overscan: 5, // Renderizar 5 linhas extras para scroll suave
    enabled: shouldVirtualize,
  });

  if (isLoading && requests.length === 0) {
    return <TableSkeleton />;
  }

  if (requests.length === 0) {
    return <TableEmptyState />;
  }

  return (
    <div className="rounded-lg border border-neutral-200 bg-white shadow-sm flex flex-col h-full">
      <div className="overflow-x-auto flex-shrink-0">
        <table ref={tableRef} className="w-full" style={{ tableLayout: 'fixed' }}>
          <TableColGroup visibleColumns={visibleColumns} />
          <thead className="bg-neutral-50 border-b border-neutral-200 sticky top-0 z-10">
            <tr>
              <th className="px-2 py-1.5 border-r border-neutral-300">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(input) => {
                    if (input) input.indeterminate = someSelected && !allSelected;
                  }}
                  onChange={(e) => onSelectAll(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-neutral-300 text-info-600 focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                />
              </th>
              {visibleColumns.map((column, index, array) => (
                <TableHeaderCell
                  key={column.id}
                  column={column}
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                  isLastColumn={index === array.length - 1}
                />
              ))}
              <th className="px-2 py-1.5 text-right text-[10px] font-semibold uppercase tracking-wide text-japhub-gray-medium border-r-0">
                Ações
              </th>
            </tr>
          </thead>
        </table>
      </div>
      
      {/* Corpo virtualizado */}
      <div
        ref={parentRef}
        className="flex-1 overflow-auto"
        style={{ maxHeight: 'calc(100vh - 300px)' }}
      >
        <table className="w-full" style={{ tableLayout: 'fixed' }}>
          <TableColGroup visibleColumns={visibleColumns} />
          <tbody className="divide-y divide-neutral-200">
            {shouldVirtualize ? (
              <>
                {/* Espaçador superior */}
                <tr>
                  <td colSpan={visibleColumns.length + 2} style={{ height: rowVirtualizer.getVirtualItems()[0]?.start ?? 0, padding: 0 }} />
                </tr>
                {/* Renderizar apenas linhas visíveis */}
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const request = requests[virtualRow.index];
                  return (
                    <TableRow
                      key={virtualRow.key}
                      request={request}
                      visibleColumns={visibleColumns}
                      isSelected={selectedIds.has(request.id)}
                      onSelect={(checked) => onSelectRow(request.id, checked)}
                      onClick={() => onRowClick(request)}
                      onEdit={() => onEdit(request)}
                      onCancel={() => onCancel(request)}
                    />
                  );
                })}
                {/* Espaçador inferior */}
                <tr>
                  <td
                    colSpan={visibleColumns.length + 2}
                    style={{
                      height:
                        rowVirtualizer.getTotalSize() -
                        (rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1]?.end ?? 0),
                      padding: 0,
                    }}
                  />
                </tr>
              </>
            ) : (
              // Renderização normal para poucos itens
              requests.map((request) => (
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
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex-shrink-0">
        <TablePagination
          page={page}
          limit={limit}
          total={total}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      </div>
    </div>
  );
};





