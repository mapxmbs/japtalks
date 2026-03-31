import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useState, useCallback } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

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
}

export const TableHeaderCell = ({ column, sortBy, sortOrder, onSort }: TableHeaderCellProps) => {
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
        'sticky top-0 border-b border-r border-japhub-gray-light bg-japhub-gray-light px-2 py-2.5',
        column.pinned ? 'left-0 z-30' : 'z-20',
        DesignTokens.typography.bodySmall,
        'font-semibold uppercase tracking-wide text-japhub-gray-medium',
        isAmount ? 'text-right' : 'text-left',
        canSort && !isSorting && 'cursor-pointer select-none hover:bg-japhub-gray-medium/10',
        isSorting && 'cursor-wait opacity-50'
      )}
      onClick={handleClick}
    >
      <div className={clsx('flex items-center gap-1', isAmount && 'justify-end')}>
        <span className="truncate">{column.label}</span>
        {canSort && (
          <span className="shrink-0 text-japhub-gray-medium">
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
    </th>
  );
};





