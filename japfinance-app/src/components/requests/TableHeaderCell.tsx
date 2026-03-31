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
  isLastColumn?: boolean;
}

export const TableHeaderCell = ({ column, sortBy, sortOrder, onSort, isLastColumn = false }: TableHeaderCellProps) => {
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

  return (
    <th
      scope="col"
      className={clsx(
        'px-2 py-2.5 text-left',
        DesignTokens.typography.bodySmall,
        'font-semibold uppercase tracking-wide text-japhub-gray-medium',
        !isLastColumn && 'border-r border-japhub-gray-light',
        canSort && !isSorting && 'cursor-pointer select-none hover:bg-japhub-gray-medium/15',
        isSorting && 'cursor-wait opacity-50',
        column.pinned && 'sticky left-0 z-10 bg-japhub-gray-light backdrop-blur-sm'
      )}
      onClick={handleClick}
    >
      <div className="flex items-center gap-1">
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





