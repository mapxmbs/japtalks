import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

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

  const handleClick = () => {
    if (canSort) {
      onSort(column.id);
    }
  };

  return (
    <th
      className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium ${
        canSort ? 'cursor-pointer select-none hover:bg-japhub-gray-medium/10' : ''
      } ${column.pinned ? 'sticky left-0 bg-japhub-gray-light z-10' : ''}`}
      onClick={handleClick}
    >
      <div className="flex items-center gap-2">
        <span>{column.label}</span>
        {canSort && (
          <span className="text-japhub-gray-medium">
            {isSorted ? (
              sortOrder === 'asc' ? (
                <ArrowUp className="h-4 w-4" />
              ) : (
                <ArrowDown className="h-4 w-4" />
              )
            ) : (
              <ArrowUpDown className="h-4 w-4 opacity-50" />
            )}
          </span>
        )}
      </div>
    </th>
  );
};





