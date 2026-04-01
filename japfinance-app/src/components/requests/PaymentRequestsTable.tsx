import { Fragment, useMemo, useState } from 'react';
import clsx from 'clsx';
import { PaymentRequest } from '../../services/types';
import { TableRow } from './TableRow';
import { TableHeaderCell } from './TableHeaderCell';
import { LoadingView } from '../ui/LoadingView';
import { TableEmptyState } from './TableEmptyState';
import { TablePagination } from './TablePagination';
import { TableExpandedRowContent } from './TableExpandedRowContent';
import { tableChrome } from './tableChrome';
import {
  DEFAULT_PAYMENT_REQUEST_COLUMN_WIDTHS,
  usePaymentRequestsColumnWidths,
} from './usePaymentRequestsColumnWidths';

interface Column {
  id: string;
  label: string;
  sortable?: boolean;
  pinned?: boolean;
  visible: boolean;
}

const CHECK_COL = 44;
const EXPAND_COL = 40;
const ACTIONS_COL = 52;

function columnWidthPx(
  columnWidths: Record<string, number>,
  columnId: string
): number {
  const w = columnWidths[columnId];
  if (typeof w === 'number' && Number.isFinite(w)) return w;
  const d = DEFAULT_PAYMENT_REQUEST_COLUMN_WIDTHS[columnId];
  return typeof d === 'number' ? d : 120;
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
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(null);
  const { columnWidths, beginColumnResize } = usePaymentRequestsColumnWidths();

  const allSelected = requests.length > 0 && requests.every((r) => selectedIds.has(r.id));
  const someSelected = requests.some((r) => selectedIds.has(r.id));

  const colSpan = visibleColumns.length + 3;

  const minTableWidth = useMemo(() => {
    let w = CHECK_COL + EXPAND_COL + ACTIONS_COL;
    for (const col of visibleColumns) {
      w += columnWidthPx(columnWidths, col.id);
    }
    return w;
  }, [visibleColumns, columnWidths]);

  const toggleExpand = (id: string) => {
    setExpandedRequestId((prev) => (prev === id ? null : id));
  };

  if (isLoading && requests.length === 0) {
    return <LoadingView inline />;
  }

  if (requests.length === 0) {
    return <TableEmptyState />;
  }

  return (
    <div
      className={clsx(
        'flex max-h-[min(72vh,880px)] min-h-[360px] flex-col overflow-hidden',
        tableChrome.card
      )}
    >
      {/* Uma única tabela: cabeçalho e corpo compartilham colunas e scroll horizontal */}
      <div className="min-h-0 flex-1 overflow-auto">
        <table
          className="w-full border-separate border-spacing-0 font-sans"
          style={{ tableLayout: 'fixed', minWidth: minTableWidth }}
        >
          <colgroup>
            <col style={{ width: CHECK_COL }} />
            <col style={{ width: EXPAND_COL }} />
            {visibleColumns.map((col) => (
              <col key={col.id} style={{ width: columnWidthPx(columnWidths, col.id) }} />
            ))}
            <col style={{ width: ACTIONS_COL }} />
          </colgroup>
          <thead>
            <tr>
              <th
                scope="col"
                className={clsx(tableChrome.headCell, tableChrome.headZ)}
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(input) => {
                    if (input) input.indeterminate = someSelected && !allSelected;
                  }}
                  onChange={(e) => onSelectAll(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-white/50 bg-japhub-gray-dark text-white accent-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-1 focus-visible:ring-offset-japhub-gray-dark"
                  aria-label="Selecionar todas nesta página"
                />
              </th>
              <th
                scope="col"
                className={clsx(tableChrome.headCell, tableChrome.headZ, 'w-10 px-1')}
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
                  onColumnResizeStart={beginColumnResize}
                />
              ))}
              <th
                scope="col"
                className={clsx(
                  tableChrome.headCell,
                  tableChrome.headZ,
                  tableChrome.headCellLast,
                  'text-right',
                  tableChrome.headText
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
                    <tr className={tableChrome.expandedRow}>
                      <td colSpan={colSpan} className={tableChrome.expandedCell}>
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
