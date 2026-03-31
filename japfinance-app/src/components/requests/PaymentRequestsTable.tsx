import { Fragment, useMemo, useState } from 'react';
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
  id: '88px',
  requester: '200px',
  createdAt: '118px',
  type: '140px',
  status: '168px',
  amount: '124px',
  dueDate: '124px',
  supplier: '220px',
  costCenter: '140px',
  attachments: '72px',
};

const CHECK_COL = 44;
const EXPAND_COL = 40;
const ACTIONS_COL = 52;

function parseColWidth(cssWidth: string): number {
  const n = parseInt(cssWidth.replace('px', '').trim(), 10);
  return Number.isFinite(n) ? n : 120;
}

const TableColGroup = ({ visibleColumns }: { visibleColumns: Column[] }) => (
  <colgroup>
    <col style={{ width: CHECK_COL }} />
    <col style={{ width: EXPAND_COL }} />
    {visibleColumns.map((col) => (
      <col key={col.id} style={{ width: COLUMN_WIDTHS[col.id] || '120px' }} />
    ))}
    <col style={{ width: ACTIONS_COL }} />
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

  const colSpan = visibleColumns.length + 3;

  const minTableWidth = useMemo(() => {
    let w = CHECK_COL + EXPAND_COL + ACTIONS_COL;
    for (const col of visibleColumns) {
      w += parseColWidth(COLUMN_WIDTHS[col.id] || '120px');
    }
    return w;
  }, [visibleColumns]);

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
        'flex max-h-[min(72vh,880px)] min-h-[360px] flex-col overflow-hidden rounded-2xl border border-japhub-gray-light bg-white',
        'shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
      )}
    >
      {/* Uma única tabela: cabeçalho e corpo compartilham colunas e scroll horizontal */}
      <div className="min-h-0 flex-1 overflow-auto">
        <table
          className="w-full border-separate border-spacing-0 font-sans"
          style={{ tableLayout: 'fixed', minWidth: minTableWidth }}
        >
          <TableColGroup visibleColumns={visibleColumns} />
          <thead>
            <tr>
              <th
                scope="col"
                className={clsx(
                  'sticky top-0 z-20 border-b border-japhub-gray-light bg-japhub-gray-light px-2 py-2.5',
                  'border-r border-japhub-gray-light'
                )}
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
                  aria-label="Selecionar todas nesta página"
                />
              </th>
              <th
                scope="col"
                className={clsx(
                  'sticky top-0 z-20 w-10 border-b border-japhub-gray-light bg-japhub-gray-light px-1 py-2.5',
                  'border-r border-japhub-gray-light'
                )}
              >
                <span className="sr-only">Ampliar linha</span>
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
              <th
                scope="col"
                className={clsx(
                  'sticky top-0 z-20 border-b border-japhub-gray-light bg-japhub-gray-light px-2 py-2.5 text-right',
                  DesignTokens.typography.bodySmall,
                  'font-semibold uppercase tracking-wide text-japhub-gray-medium'
                )}
              >
                Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request, index) => {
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
                    <tr className="bg-japhub-gray-light/40">
                      <td colSpan={colSpan} className="border-b border-japhub-gray-light p-0">
                        <TableExpandedRowContent
                          request={request}
                          onOpenDetails={() => onRowClick(request)}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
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
