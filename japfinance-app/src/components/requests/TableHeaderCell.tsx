import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useState, useCallback } from 'react';
import clsx from 'clsx';
import { tableChrome } from './tableChrome';

interface Column {
  id: string;
  label: string;
  sortable?: boolean;
  pinned?: boolean;
  visible: boolean;
}

interface TableHeaderCellProps {
  column: Column;
  sortBy?: string;
  sortOrder: 'asc' | 'desc';
  onSort: (column: string) => void;
  /** Arrastar a borda direita do cabeçalho para redimensionar a coluna */
  onColumnResizeStart?: (columnId: string, clientX: number) => void;
}

export const TableHeaderCell = ({
  column,
  sortBy,
  sortOrder,
  onSort,
  onColumnResizeStart,
}: TableHeaderCellProps) => {
  const isSorted = sortBy === column.id;
  const canSort = column.sortable !== false;
  const [isSorting, setIsSorting] = useState(false);

  const handleClick = useCallback(() => {
    if (!canSort || isSorting) {
      return;
    }

    setIsSorting(true);
    onSort(column.id);
    
    // Resetar após 500ms
    setTimeout(() => {
      setIsSorting(false);
    }, 500);
  }, [canSort, isSorting, onSort, column.id]);

  const isAmount = column.id === 'amount';

  return (
    <th
      scope="col"
      className={clsx(
        tableChrome.headCell,
        column.pinned ? tableChrome.headPinned : tableChrome.headZ,
        tableChrome.headText,
        'relative',
        isAmount ? 'text-right' : 'text-left',
        canSort &&
          !isSorting &&
          'cursor-pointer select-none hover:bg-black/20 active:bg-black/30',
        isSorting && 'cursor-wait opacity-50'
      )}
      onClick={handleClick}
    >
      <div className={clsx('flex items-center gap-1 pr-1', isAmount && 'justify-end')}>
        <span className="min-w-0 truncate">{column.label}</span>
        {canSort && (
          <span className="shrink-0 text-white/80">
            {isSorted ? (
              sortOrder === 'asc' ? (
                <ArrowUp className="h-3 w-3" strokeWidth={2} />
              ) : (
                <ArrowDown className="h-3 w-3" strokeWidth={2} />
              )
            ) : (
              <ArrowUpDown className="h-3 w-3 opacity-60" strokeWidth={2} />
            )}
          </span>
        )}
      </div>
      {onColumnResizeStart && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Redimensionar coluna ${column.label}`}
          className={clsx(
            'absolute right-0 top-0 z-[25] h-full w-2.5 cursor-col-resize touch-none',
            'border-0 bg-transparent p-0 hover:bg-black/35 active:bg-black/45',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/40'
          )}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onColumnResizeStart(column.id, e.clientX);
          }}
          onClick={(e) => e.stopPropagation()}
        />
      )}
    </th>
  );
};





