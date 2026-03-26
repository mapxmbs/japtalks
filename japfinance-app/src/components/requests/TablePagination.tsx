import { ChevronLeft, ChevronRight } from 'lucide-react';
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
    <div className="flex items-center justify-between border-t border-neutral-200 px-3 py-1.5">
      <div className="flex items-center gap-3">
        <span className="text-xs text-japhub-gray-medium">
          {start}-{end} de {total}
        </span>
        <select
          value={limit}
          onChange={handleLimitChange}
          disabled={isChanging}
          className="rounded border border-neutral-200 bg-white px-2 py-1 text-xs text-japhub-text focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-wait"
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
        <span className="text-xs text-japhub-gray-medium min-w-[60px] text-center">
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





