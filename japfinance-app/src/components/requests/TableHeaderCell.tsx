import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useState, useCallback } from 'react';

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
      className={`px-2 py-1.5 text-left text-[10px] font-semibold uppercase tracking-wide text-japhub-gray-medium ${
        !isLastColumn ? 'border-r border-neutral-300' : ''
      } ${
        canSort && !isSorting ? 'cursor-pointer select-none hover:bg-neutral-100' : ''
      } ${
        isSorting ? 'opacity-50 cursor-wait' : ''
      } ${column.pinned ? 'sticky left-0 bg-neutral-50 z-10' : ''}`}
      onClick={handleClick}
    >
      <div className="flex items-center gap-1">
        <span className="truncate">{column.label}</span>
        {canSort && (
          <span className="text-japhub-gray-medium shrink-0">
            {isSorted ? (
              sortOrder === 'asc' ? (
                <ArrowUp className="h-3 w-3" />
              ) : (
                <ArrowDown className="h-3 w-3" />
              )
            ) : (
              <ArrowUpDown className="h-3 w-3 opacity-50" />
            )}
          </span>
        )}
      </div>
    </th>
  );
};





