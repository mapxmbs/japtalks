import { Fragment, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { PaymentRequest } from '../../services/types';
import { TableRow } from './TableRow';
import { TableHeaderCell } from './TableHeaderCell';
import { TableSkeleton } from './TableSkeleton';
import { TableEmptyState } from './TableEmptyState';
import { TablePagination } from './TablePagination';
import { TableExpandedRowContent } from './TableExpandedRowContent';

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
    <col style={{ width: '36px' }} />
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
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(null);

  const allSelected = requests.length > 0 && requests.every((r) => selectedIds.has(r.id));
  const someSelected = requests.some((r) => selectedIds.has(r.id));

  const parentRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  const shouldVirtualize = requests.length > 20 && expandedRequestId === null;

  const rowVirtualizer = useVirtualizer({
    count: requests.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 56,
    overscan: 5,
    enabled: shouldVirtualize,
  });

  const colSpan = visibleColumns.length + 3;

  const toggleExpand = (id: string) => {
    setExpandedRequestId((prev) => (prev === id ? null : id));
  };

  if (isLoading && requests.length === 0) {
    return <TableSkeleton />;
  }

  if (requests.length === 0) {
    return <TableEmptyState />;
  }

  return (
    <div
      className={clsx(
        'flex h-full flex-col overflow-hidden',
        'rounded-2xl border border-japhub-gray-light',
        'bg-gradient-to-b from-japhub-gray-light/90 to-japhub-gray-light/50',
        'shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
      )}
    >
      <div className="flex-shrink-0 overflow-x-auto">
        <table ref={tableRef} className="w-full font-sans" style={{ tableLayout: 'fixed' }}>
          <TableColGroup visibleColumns={visibleColumns} />
          <thead
            className={clsx(
              'sticky top-0 z-10 border-b border-japhub-gray-light',
              'bg-japhub-gray-light/90 backdrop-blur-sm'
            )}
          >
            <tr>
              <th
                scope="col"
                className="border-r border-japhub-gray-light px-2 py-2.5"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(input) => {
                    if (input) input.indeterminate = someSelected && !allSelected;
                  }}
                  onChange={(e) => onSelectAll(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-japhub-gray-medium text-japhub-gray-dark focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/25 focus-visible:ring-offset-1"
                />
              </th>
              <th scope="col" className="w-9 border-r border-japhub-gray-light px-1 py-2.5">
                <span className="sr-only">Ampliar linha</span>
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
              <th
                scope="col"
                className={clsx(
                  'border-r-0 px-2 py-2.5 text-right',
                  DesignTokens.typography.bodySmall,
                  'font-semibold uppercase tracking-wide text-japhub-gray-medium'
                )}
              >
                Ações
              </th>
            </tr>
          </thead>
        </table>
      </div>

      <div
        ref={parentRef}
        className="min-h-[320px] flex-1 overflow-auto bg-japhub-gray-light/80"
        style={{ maxHeight: 'min(72vh, 900px)' }}
      >
        <table className="w-full font-sans" style={{ tableLayout: 'fixed' }}>
          <TableColGroup visibleColumns={visibleColumns} />
          <tbody>
            {shouldVirtualize ? (
              <>
                <tr>
                  <td colSpan={colSpan} style={{ height: rowVirtualizer.getVirtualItems()[0]?.start ?? 0, padding: 0 }} />
                </tr>
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const request = requests[virtualRow.index];
                  return (
                    <TableRow
                      key={request.id}
                      request={request}
                      visibleColumns={visibleColumns}
                      isSelected={selectedIds.has(request.id)}
                      isExpanded={false}
                      onToggleExpand={() => toggleExpand(request.id)}
                      rowIndex={virtualRow.index}
                      onSelect={(checked) => onSelectRow(request.id, checked)}
                      onClick={() => onRowClick(request)}
                      onEdit={() => onEdit(request)}
                      onCancel={() => onCancel(request)}
                    />
                  );
                })}
                <tr>
                  <td
                    colSpan={colSpan}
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
              requests.map((request, index) => {
                const isExpanded = expandedRequestId === request.id;
                return (
                  <Fragment key={request.id}>
                    <TableRow
                      request={request}
                      visibleColumns={visibleColumns}
                      isSelected={selectedIds.has(request.id)}
                      isExpanded={isExpanded}
                      onToggleExpand={() => toggleExpand(request.id)}
                      rowIndex={index}
                      onSelect={(checked) => onSelectRow(request.id, checked)}
                      onClick={() => onRowClick(request)}
                      onEdit={() => onEdit(request)}
                      onCancel={() => onCancel(request)}
                    />
                    {isExpanded && (
                      <tr className="bg-japhub-gray-light/50">
                        <td colSpan={colSpan} className="p-0">
                          <TableExpandedRowContent
                            request={request}
                            onOpenDetails={() => onRowClick(request)}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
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
