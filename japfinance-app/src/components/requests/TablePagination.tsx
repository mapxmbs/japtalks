import { ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { Button } from '../ui/Button';
import { useState, useCallback } from 'react';

interface TablePaginationProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

export const TablePagination = ({
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
}: TablePaginationProps) => {
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const [isChanging, setIsChanging] = useState(false);

  const handlePageChange = useCallback((newPage: number) => {
    if (isChanging) {
      return;
    }
    setIsChanging(true);
    onPageChange(newPage);
    setTimeout(() => setIsChanging(false), 300);
  }, [isChanging, onPageChange]);

  const handleLimitChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    if (isChanging) {
      return;
    }
    setIsChanging(true);
    onLimitChange(Number(e.target.value));
    setTimeout(() => setIsChanging(false), 300);
  }, [isChanging, onLimitChange]);

  return (
    <div
      className={clsx(
        'flex items-center justify-between border-t border-japhub-gray-light px-3 py-2.5',
        'bg-japhub-gray-medium/20/25'
      )}
    >
      <div className="flex items-center gap-3">
        <span className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums text-japhub-gray-dark')}>
          {start}-{end} de {total}
        </span>
        <select
          value={limit}
          onChange={handleLimitChange}
          disabled={isChanging}
          className={clsx(
            DesignTokens.typography.bodySmall,
            'rounded-lg border border-japhub-gray-light bg-white px-2 py-1 text-japhub-gray-dark',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1',
            'disabled:cursor-wait disabled:opacity-50'
          )}
        >
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
          <option value={100}>100</option>
        </select>
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => handlePageChange(page - 1)}
          disabled={page === 1 || isChanging}
          className="h-7 px-2"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <span className={clsx(DesignTokens.typography.bodySmall, 'min-w-[60px] text-center tabular-nums text-japhub-gray-medium')}>
          {page}/{totalPages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => handlePageChange(page + 1)}
          disabled={page >= totalPages || isChanging}
          className="h-7 px-2"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};





